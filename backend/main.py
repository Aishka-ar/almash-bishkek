import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel
from database import get_connection, init_db


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="ALMASH API", lifespan=lifespan)

FRONTEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "frontend"))


class ItemCreate(BaseModel):
    owner_id: int
    title: str
    description: str
    category: str
    age: str
    condition: str
    looking_for: str
    image_url: str


class SaveToggle(BaseModel):
    user_id: int
    item_id: int


class SwapCreate(BaseModel):
    from_user_id: int
    target_item_id: int
    offered_item_text: str


@app.get("/api/users")
def get_all_users():
    conn = get_connection()
    users = conn.execute("SELECT * FROM users").fetchall()
    conn.close()
    return [dict(u) for u in users]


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
def get_items(category: str = "", search: str = "", user_id: int = 1):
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

    conn.close()

    result = []
    for r in rows:
        item = dict(r)
        item["is_saved"] = item["id"] in saved_ids
        result.append(item)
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


app.mount("/static", StaticFiles(directory=FRONTEND_DIR), name="static")


@app.get("/")
def serve_index():
    return FileResponse(os.path.join(FRONTEND_DIR, "index.html"))