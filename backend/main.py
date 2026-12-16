import os
import re
import uuid
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from database import get_connection, init_db
try:
    from backend.database import get_connection, init_db
except ModuleNotFoundError:
    from database import get_connection, init_db

@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="ALMASH API", lifespan=lifespan)

BASE_DIR = os.path.dirname(__file__)
FRONTEND_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "frontend"))
UPLOADS_DIR = os.path.abspath(os.path.join(BASE_DIR, "uploads"))
os.makedirs(UPLOADS_DIR, exist_ok=True)


class UserCreate(BaseModel):
    full_name: str
    username: str
    district: str


class ItemCreate(BaseModel):
    owner_id: int
    title: str
    description: str
    category: str
    age: str
    condition: str
    looking_for: str
    image_url: str = ""


class SaveToggle(BaseModel):
    user_id: int
    item_id: int


class SwapCreate(BaseModel):
    from_user_id: int
    target_item_id: int
    offered_item_text: str


STOP_WORDS = {
    "для", "или", "без", "при", "над", "под", "про", "как", "что", "это",
    "взамен", "хочу", "вещь", "очень", "хорошем", "отличном", "новое", "состояние"
}


def extract_keywords(text: str) -> set[str]:
    words = re.findall(r"[а-яёa-z0-9]{3,}", text.lower())
    return {w for w in words if w not in STOP_WORDS}


def compute_recommendations(conn, user_id: int, items: list[dict]) -> list[dict]:
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    user_district = user["district"] if user else ""

    # Сигналы пользователя: сохранённые вещи (вес x3) + отправленные обмены (вес x2) + свои вещи (вес x1)
    saved_items = conn.execute(
        """SELECT items.title, items.description, items.category, items.looking_for
           FROM saved_items JOIN items ON saved_items.item_id = items.id
           WHERE saved_items.user_id = ?""",
        (user_id,),
    ).fetchall()

    swapped_items = conn.execute(
        """SELECT items.title, items.description, items.category, items.looking_for
           FROM swaps JOIN items ON swaps.target_item_id = items.id
           WHERE swaps.from_user_id = ?""",
        (user_id,),
    ).fetchall()

    my_items = conn.execute(
        """SELECT title, description, category, looking_for
           FROM items WHERE owner_id = ?""",
        (user_id,),
    ).fetchall()

    cat_weights: dict[str, int] = {}
    keyword_weights: dict[str, int] = {}
    desired_keywords: set[str] = set()

    for row in saved_items:
        cat_weights[row["category"]] = cat_weights.get(row["category"], 0) + 4
        for kw in extract_keywords(f"{row['title']} {row['description']}"):
            keyword_weights[kw] = keyword_weights.get(kw, 0) + 3

    for row in swapped_items:
        cat_weights[row["category"]] = cat_weights.get(row["category"], 0) + 3
        for kw in extract_keywords(f"{row['title']} {row['description']}"):
            keyword_weights[kw] = keyword_weights.get(kw, 0) + 2

    # Что пользователь сам ищет взамен за свои вещи
    for row in my_items:
        desired_keywords |= extract_keywords(row["looking_for"])

    scored = []
    for item in items:
        score = 0
        reasons = []

        # Не продвигаем собственные вещи в персональной ленте
        if item["owner_id"] == user_id:
            item["rec_score"] = -10
            item["rec_reason"] = ""
            scored.append(item)
            continue

        # 1. Совпадение по категории интересов
        c_score = cat_weights.get(item["category"], 0)
        if c_score > 0:
            score += c_score
            reasons.append(f"категория «{item['category']}»")

        # 2. Совпадение по ключевым словам из лайков/закладок
        item_words = extract_keywords(f"{item['title']} {item['description']}")
        matched_kws = [w for w in item_words if w in keyword_weights]
        if matched_kws:
            score += sum(keyword_weights[w] for w in matched_kws)
            reasons.append(f"похоже на сохранённое ({matched_kws[0]})")

        # 3. Прямое совпадение с тем, что пользователь хочет получить взамен
        want_matches = item_words & desired_keywords
        if want_matches:
            score += 5 * len(want_matches)
            reasons.append(f"вы искали «{next(iter(want_matches))}»")

        # 4. Локальный бонус за свой район Бишкека
        if user_district and item["district"] == user_district:
            score += 2
            reasons.append("в вашем районе")

        item["rec_score"] = score
        item["rec_reason"] = " • ".join(reasons[:2]) if score > 0 else ""
        scored.append(item)

    scored.sort(key=lambda x: (x["rec_score"], x["id"]), reverse=True)
    return scored


@app.post("/api/upload")
async def upload_image(file: UploadFile = File(...)):
    ext = os.path.splitext(file.filename or "")[1].lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        raise HTTPException(status_code=400, detail="Поддерживаются только изображения (JPG, PNG, WEBP)")

    filename = f"{uuid.uuid4().hex}{ext}"
    filepath = os.path.join(UPLOADS_DIR, filename)

    content = await file.read()
    with open(filepath, "wb") as f:
        f.write(content)

    return {"url": f"/uploads/{filename}"}


@app.get("/api/users")
def get_all_users():
    conn = get_connection()
    users = conn.execute("SELECT * FROM users ORDER BY id ASC").fetchall()
    conn.close()
    return [dict(u) for u in users]


@app.post("/api/users")
def create_user(user: UserCreate):
    clean_username = user.username.strip().lstrip("@")
    if not user.full_name.strip() or not clean_username:
        raise HTTPException(status_code=400, detail="Заполните имя и никнейм")

    conn = get_connection()
    cursor = conn.cursor()
    existing = cursor.execute(
        "SELECT id FROM users WHERE username = ?", (clean_username,)
    ).fetchone()
    if existing:
        conn.close()
        raise HTTPException(status_code=400, detail="Такой никнейм уже занят")

    cursor.execute(
        "INSERT INTO users (username, full_name, district) VALUES (?, ?, ?)",
        (clean_username, user.full_name.strip(), user.district.strip() or "Октябрьский район"),
    )
    new_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return {"id": new_id, "username": clean_username, "full_name": user.full_name.strip(), "district": user.district}


@app.get("/api/users/{user_id}/profile")
def get_user_profile(user_id: int):
    conn = get_connection()
    user = conn.execute("SELECT * FROM users WHERE id = ?", (user_id,)).fetchone()
    if not user:
        conn.close()
        raise HTTPException(status_code=404, detail="Пользователь не найден")

    my_items = conn.execute(
        """SELECT items.*, users.username, users.full_name, users.district
           FROM items JOIN users ON items.owner_id = users.id
           WHERE owner_id = ? ORDER BY items.id DESC""",
        (user_id,),
    ).fetchall()

    saved_items = conn.execute(
        """SELECT items.*, users.username, users.full_name, users.district
           FROM saved_items
           JOIN items ON saved_items.item_id = items.id
           JOIN users ON items.owner_id = users.id
           WHERE saved_items.user_id = ? ORDER BY saved_items.id DESC""",
        (user_id,),
    ).fetchall()

    incoming_swaps = conn.execute(
        """SELECT swaps.*, items.title AS target_title, users.full_name AS from_name, users.username AS from_username
           FROM swaps
           JOIN items ON swaps.target_item_id = items.id
           JOIN users ON swaps.from_user_id = users.id
           WHERE items.owner_id = ? ORDER BY swaps.id DESC""",
        (user_id,),
    ).fetchall()

    conn.close()
    return {
        "user": dict(user),
        "my_items": [dict(i) for i in my_items],
        "saved_items": [dict(i) for i in saved_items],
        "incoming_swaps": [dict(s) for s in incoming_swaps],
    }


@app.get("/api/items")
def get_items(category: str = "", search: str = "", user_id: int = 1, for_you: bool = False):
    conn = get_connection()
    query = """
        SELECT items.*, users.username, users.full_name, users.district
        FROM items
        JOIN users ON items.owner_id = users.id
        WHERE 1=1
    """
    params = []

    if category and category != "Все":
        query += " AND items.category = ?"
        params.append(category)

    if search.strip():
        query += " AND (items.title LIKE ? OR items.description LIKE ? OR items.looking_for LIKE ?)"
        like = f"%{search.strip()}%"
        params.extend([like, like, like])

    query += " ORDER BY items.id DESC"
    rows = conn.execute(query, params).fetchall()

    saved_rows = conn.execute(
        "SELECT item_id FROM saved_items WHERE user_id = ?", (user_id,)
    ).fetchall()
    saved_ids = {r["item_id"] for r in saved_rows}

    result = []
    for r in rows:
        item = dict(r)
        item["is_saved"] = item["id"] in saved_ids
        item["rec_score"] = 0
        item["rec_reason"] = ""
        result.append(item)

    if for_you:
        result = compute_recommendations(conn, user_id, result)

    conn.close()
    return result


@app.post("/api/items")
def create_item(item: ItemCreate):
    conn = get_connection()
    cursor = conn.cursor()
    image = item.image_url.strip() or "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600"
    cursor.execute(
        """INSERT INTO items
           (owner_id, title, description, category, age, condition, looking_for, image_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (item.owner_id, item.title, item.description, item.category, item.age, item.condition, item.looking_for, image),
    )
    new_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return {"status": "ok", "id": new_id}


@app.put("/api/items/{item_id}")
def update_item(item_id: int, item: ItemCreate):
    conn = get_connection()
    cursor = conn.cursor()
    existing = cursor.execute(
        "SELECT owner_id, image_url FROM items WHERE id = ?", (item_id,)
    ).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Вещь не найдена")
    if existing["owner_id"] != item.owner_id:
        conn.close()
        raise HTTPException(status_code=403, detail="Можно редактировать только свои вещи")

    image = item.image_url.strip() or existing["image_url"]
    cursor.execute(
        """UPDATE items
           SET title = ?, description = ?, category = ?, age = ?, condition = ?, looking_for = ?, image_url = ?
           WHERE id = ?""",
        (item.title, item.description, item.category, item.age, item.condition, item.looking_for, image, item_id),
    )
    conn.commit()
    conn.close()
    return {"status": "ok"}


@app.delete("/api/items/{item_id}")
def delete_item(item_id: int, user_id: int):
    conn = get_connection()
    cursor = conn.cursor()
    existing = cursor.execute(
        "SELECT owner_id FROM items WHERE id = ?", (item_id,)
    ).fetchone()
    if not existing:
        conn.close()
        raise HTTPException(status_code=404, detail="Вещь не найдена")
    if existing["owner_id"] != user_id:
        conn.close()
        raise HTTPException(status_code=403, detail="Можно удалять только свои вещи")

    cursor.execute("DELETE FROM items WHERE id = ?", (item_id,))
    conn.commit()
    conn.close()
    return {"status": "ok"}


@app.post("/api/saved/toggle")
def toggle_saved(data: SaveToggle):
    conn = get_connection()
    cursor = conn.cursor()
    existing = cursor.execute(
        "SELECT id FROM saved_items WHERE user_id = ? AND item_id = ?",
        (data.user_id, data.item_id),
    ).fetchone()

    if existing:
        cursor.execute("DELETE FROM saved_items WHERE id = ?", (existing["id"],))
        saved = False
    else:
        cursor.execute(
            "INSERT INTO saved_items (user_id, item_id) VALUES (?, ?)",
            (data.user_id, data.item_id),
        )
        saved = True

    conn.commit()
    conn.close()
    return {"status": "ok", "saved": saved}


@app.post("/api/swaps")
def create_swap(swap: SwapCreate):
    conn = get_connection()
    cursor = conn.cursor()
    cursor.execute(
        """INSERT INTO swaps (from_user_id, target_item_id, offered_item_text)
           VALUES (?, ?, ?)""",
        (swap.from_user_id, swap.target_item_id, swap.offered_item_text),
    )
    conn.commit()
    conn.close()
    return {"status": "ok"}


app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")
app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")


@app.get("/")
def serve_index():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))