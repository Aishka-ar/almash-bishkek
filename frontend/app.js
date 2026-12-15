let currentUserId = 1;
let currentCategory = "Все";
let searchQuery = "";

const userSelect = document.getElementById("currentUserSelect");
const itemsGrid = document.getElementById("itemsGrid");
const feedView = document.getElementById("feedView");
const profileView = document.getElementById("profileView");

async function init() {
  const res = await fetch("/api/users");
  const users = await res.json();
  userSelect.innerHTML = users
    .map(
      (u) => `<option value="${u.id}">${u.full_name} (@${u.username})</option>`,
    )
    .join("");
  currentUserId = Number(userSelect.value);
  await loadItems();
}

async function loadItems() {
  const params = new URLSearchParams({
    category: currentCategory,
    search: searchQuery,
    user_id: currentUserId,
  });
  const res = await fetch(`/api/items?${params.toString()}`);
  const items = await res.json();
  renderCards(items, itemsGrid, true);
}

function renderCards(items, container, showActions = true) {
  if (!items.length) {
    container.innerHTML = "<p>Пока здесь ничего нет.</p>";
    return;
  }

  container.innerHTML = items
    .map((item) => {
      const isMine = item.owner_id === currentUserId;
      return `
        <article class="card">
          <div class="card-img-wrap">
            <img src="${item.image_url}" alt="${item.title}" />
            ${
              showActions
                ? `<button class="save-btn" onclick="toggleSave(${item.id})" title="Сохранить">
                     ${item.is_saved ? "🔖" : "🤍"}
                   </button>`
                : ""
            }
          </div>
          <div class="card-body">
            <div class="card-tags">
              <span class="tag">${item.category}</span>
              <span class="tag">${item.condition}</span>
              <span class="tag">${item.age}</span>
            </div>
            <h3>${item.title}</h3>
            <p class="card-desc">${item.description}</p>
            <div class="want-box">
              <strong>Хочу взамен:</strong> ${item.looking_for}
            </div>
            <div class="card-footer">
              <div class="owner-info">
                <strong>${item.full_name}</strong><br />
                📍 ${item.district}
              </div>
              ${
                showActions && !isMine
                  ? `<button class="btn btn-primary" onclick="openSwapModal(${item.id}, '${item.title.replace(/'/g, "\\'")}')">Обменять</button>`
                  : `<span class="tag">${isMine ? "Ваша вещь" : ""}</span>`
              }
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

async function toggleSave(itemId) {
  await fetch("/api/saved/toggle", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: currentUserId, item_id: itemId }),
  });
  await loadItems();
  if (!profileView.classList.contains("hidden")) {
    await loadProfile();
  }
}

function openSwapModal(itemId, title) {
  document.getElementById("swapTargetId").value = itemId;
  document.getElementById("swapTargetTitle").textContent = title;
  document.getElementById("swapOfferText").value = "";
  document.getElementById("swapModal").classList.remove("hidden");
}

async function loadProfile() {
  const res = await fetch(`/api/users/${currentUserId}/profile`);
  const data = await res.json();

  document.getElementById("profileName").textContent = data.user.full_name;
  document.getElementById("profileMeta").textContent =
    `@${data.user.username} • ${data.user.district}`;
  document.getElementById("myCount").textContent = data.my_items.length;
  document.getElementById("savedCount").textContent = data.saved_items.length;
  document.getElementById("swapsCount").textContent =
    data.incoming_swaps.length;

  renderCards(data.my_items, document.getElementById("myItemsPanel"), false);
  renderCards(
    data.saved_items,
    document.getElementById("savedItemsPanel"),
    false,
  );

  const swapsPanel = document.getElementById("swapsPanel");
  if (!data.incoming_swaps.length) {
    swapsPanel.innerHTML = "<p>Входящих предложений обмена пока нет.</p>";
  } else {
    swapsPanel.innerHTML = data.incoming_swaps
      .map(
        (s) => `
        <div class="swap-card">
          <p><strong>${s.from_name}</strong> (@${s.from_username}) хочет вашу вещь: <strong>${s.target_title}</strong></p>
          <p style="margin-top:6px;">💬 Предлагает: ${s.offered_item_text}</p>
        </div>
      `,
      )
      .join("");
  }
}

// События интерфейса
userSelect.addEventListener("change", async () => {
  currentUserId = Number(userSelect.value);
  await loadItems();
  if (!profileView.classList.contains("hidden")) {
    await loadProfile();
  }
});

document.getElementById("searchInput").addEventListener("input", async (e) => {
  searchQuery = e.target.value;
  await loadItems();
});

document.querySelectorAll(".cat-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    document
      .querySelectorAll(".cat-btn")
      .forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentCategory = btn.dataset.cat;
    await loadItems();
  });
});

document.getElementById("profileTabBtn").addEventListener("click", async () => {
  feedView.classList.add("hidden");
  profileView.classList.remove("hidden");
  await loadProfile();
});

document.getElementById("backToFeedBtn").addEventListener("click", () => {
  profileView.classList.add("hidden");
  feedView.classList.remove("hidden");
});

document.getElementById("logoBtn").addEventListener("click", () => {
  profileView.classList.add("hidden");
  feedView.classList.remove("hidden");
});

document.querySelectorAll(".ptab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document
      .querySelectorAll(".ptab")
      .forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");

    document.getElementById("myItemsPanel").classList.add("hidden");
    document.getElementById("savedItemsPanel").classList.add("hidden");
    document.getElementById("swapsPanel").classList.add("hidden");

    const target = tab.dataset.ptab;
    if (target === "myItems")
      document.getElementById("myItemsPanel").classList.remove("hidden");
    if (target === "savedItems")
      document.getElementById("savedItemsPanel").classList.remove("hidden");
    if (target === "swaps")
      document.getElementById("swapsPanel").classList.remove("hidden");
  });
});

document.getElementById("openAddModalBtn").addEventListener("click", () => {
  document.getElementById("addModal").classList.remove("hidden");
});

document.querySelectorAll(".close-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById(btn.dataset.close).classList.add("hidden");
  });
});

document.getElementById("addItemForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    owner_id: currentUserId,
    title: document.getElementById("itemTitle").value,
    description: document.getElementById("itemDesc").value,
    category: document.getElementById("itemCategory").value,
    condition: document.getElementById("itemCondition").value,
    age: document.getElementById("itemAge").value,
    looking_for: document.getElementById("itemLookingFor").value,
    image_url: document.getElementById("itemImage").value,
  };

  await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  e.target.reset();
  document.getElementById("addModal").classList.add("hidden");
  await loadItems();
});

document.getElementById("swapForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    from_user_id: currentUserId,
    target_item_id: Number(document.getElementById("swapTargetId").value),
    offered_item_text: document.getElementById("swapOfferText").value,
  };

  await fetch("/api/swaps", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  document.getElementById("swapModal").classList.add("hidden");
  alert("Предложение обмена отправлено владельцу!");
});

init();
