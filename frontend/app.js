let currentUserId = 1;
let currentCategory = "Все";
let searchQuery = "";
let isForYouMode = false;
let loadedItemsMap = {};

const userSelect = document.getElementById("currentUserSelect");
const itemsGrid = document.getElementById("itemsGrid");
const feedView = document.getElementById("feedView");
const profileView = document.getElementById("profileView");

async function uploadSelectedFile(fileInput) {
  if (!fileInput.files || !fileInput.files.length) return null;
  const formData = new FormData();
  formData.append("file", fileInput.files[0]);

  const res = await fetch("/api/upload", {
    method: "POST",
    body: formData,
  });
  if (!res.ok) {
    alert("Не удалось загрузить фото. Выберите JPG, PNG или WEBP.");
    return null;
  }
  const data = await res.json();
  return data.url;
}

function bindPreview(fileInputId, previewImgId) {
  const input = document.getElementById(fileInputId);
  const preview = document.getElementById(previewImgId);
  input.addEventListener("change", () => {
    if (input.files && input.files[0]) {
      preview.src = URL.createObjectURL(input.files[0]);
      preview.classList.remove("hidden");
    } else {
      preview.classList.add("hidden");
    }
  });
}

async function loadUsers(selectIdToKeep = null) {
  const res = await fetch("/api/users");
  const users = await res.json();
  userSelect.innerHTML = users
    .map(
      (u) => `<option value="${u.id}">${u.full_name} (@${u.username})</option>`,
    )
    .join("");
  if (selectIdToKeep) {
    userSelect.value = String(selectIdToKeep);
  }
  currentUserId = Number(userSelect.value);
}

async function init() {
  bindPreview("itemFile", "addPreview");
  bindPreview("editItemFile", "editPreview");
  await loadUsers();
  await loadItems();
}

async function loadItems() {
  const params = new URLSearchParams({
    category: currentCategory,
    search: searchQuery,
    user_id: currentUserId,
    for_you: isForYouMode,
  });
  const res = await fetch(`/api/items?${params.toString()}`);
  const items = await res.json();
  items.forEach((item) => {
    loadedItemsMap[item.id] = item;
  });
  renderCards(items, itemsGrid, true);
}

function renderCards(items, container, showActions = true) {
  if (!items.length) {
    container.innerHTML = "<p>Пока здесь ничего нет.</p>";
    return;
  }

  container.innerHTML = items
    .map((item) => {
      loadedItemsMap[item.id] = item;
      const isMine = item.owner_id === currentUserId;

      let footerAction = "";
      if (isMine) {
        footerAction = `
          <div style="display:flex; gap:6px;">
            <button class="btn btn-outline" style="padding:6px 10px;" onclick="openEditModal(${item.id})" title="Редактировать">✏️</button>
            <button class="btn btn-outline" style="padding:6px 10px;" onclick="deleteItem(${item.id})" title="Удалить">🗑️</button>
          </div>
        `;
      } else if (showActions) {
        footerAction = `<button class="btn btn-primary" onclick="openSwapModal(${item.id}, '${item.title.replace(/'/g, "\\'")}')">Обменять</button>`;
      }

      const recBadge =
        isForYouMode && item.rec_reason
          ? `<div class="rec-badge">✨ Рекомендация (score ${item.rec_score}): ${item.rec_reason}</div>`
          : "";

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
            ${recBadge}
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
              ${footerAction}
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function openEditModal(itemId) {
  const item = loadedItemsMap[itemId];
  if (!item) return;

  document.getElementById("editItemId").value = item.id;
  document.getElementById("editItemTitle").value = item.title;
  document.getElementById("editItemDesc").value = item.description;
  document.getElementById("editItemCategory").value = item.category;
  document.getElementById("editItemCondition").value = item.condition;
  document.getElementById("editItemAge").value = item.age;
  document.getElementById("editItemLookingFor").value = item.looking_for;
  document.getElementById("editItemImage").value = item.image_url;
  document.getElementById("editItemFile").value = "";

  const preview = document.getElementById("editPreview");
  preview.src = item.image_url;
  preview.classList.remove("hidden");

  document.getElementById("editModal").classList.remove("hidden");
}

async function deleteItem(itemId) {
  if (!confirm("Точно удалить эту вещь?")) return;

  await fetch(`/api/items/${itemId}?user_id=${currentUserId}`, {
    method: "DELETE",
  });

  await loadItems();
  if (!profileView.classList.contains("hidden")) {
    await loadProfile();
  }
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

// Переключатели ленты «Все объявления» / «Для вас»
document.getElementById("modeAllBtn").addEventListener("click", async () => {
  isForYouMode = false;
  document.getElementById("modeAllBtn").classList.add("active");
  document.getElementById("modeForYouBtn").classList.remove("active");
  document.getElementById("forYouBanner").classList.add("hidden");
  await loadItems();
});

document.getElementById("modeForYouBtn").addEventListener("click", async () => {
  isForYouMode = true;
  document.getElementById("modeForYouBtn").classList.add("active");
  document.getElementById("modeAllBtn").classList.remove("active");
  document.getElementById("forYouBanner").classList.remove("hidden");
  await loadItems();
});

// Регистрация нового аккаунта
document
  .getElementById("openRegisterModalBtn")
  .addEventListener("click", () => {
    document.getElementById("registerModal").classList.remove("hidden");
  });

document
  .getElementById("registerForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: document.getElementById("regFullName").value,
        username: document.getElementById("regUsername").value,
        district: document.getElementById("regDistrict").value,
      }),
    });
    if (!res.ok) {
      const err = await res.json();
      alert(err.detail || "Ошибка регистрации");
      return;
    }
    const newUser = await res.json();
    e.target.reset();
    document.getElementById("registerModal").classList.add("hidden");
    await loadUsers(newUser.id);
    await loadItems();
  });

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
  document.getElementById("addPreview").classList.add("hidden");
  document.getElementById("addModal").classList.remove("hidden");
});

document.querySelectorAll(".close-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.getElementById(btn.dataset.close).classList.add("hidden");
  });
});

document.getElementById("addItemForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const uploadedUrl = await uploadSelectedFile(
    document.getElementById("itemFile"),
  );
  const imageUrl = uploadedUrl || document.getElementById("itemImage").value;

  const payload = {
    owner_id: currentUserId,
    title: document.getElementById("itemTitle").value,
    description: document.getElementById("itemDesc").value,
    category: document.getElementById("itemCategory").value,
    condition: document.getElementById("itemCondition").value,
    age: document.getElementById("itemAge").value,
    looking_for: document.getElementById("itemLookingFor").value,
    image_url: imageUrl,
  };

  await fetch("/api/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  e.target.reset();
  document.getElementById("addPreview").classList.add("hidden");
  document.getElementById("addModal").classList.add("hidden");
  await loadItems();
});

document
  .getElementById("editItemForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const itemId = Number(document.getElementById("editItemId").value);
    const uploadedUrl = await uploadSelectedFile(
      document.getElementById("editItemFile"),
    );
    const imageUrl =
      uploadedUrl || document.getElementById("editItemImage").value;

    const payload = {
      owner_id: currentUserId,
      title: document.getElementById("editItemTitle").value,
      description: document.getElementById("editItemDesc").value,
      category: document.getElementById("editItemCategory").value,
      condition: document.getElementById("editItemCondition").value,
      age: document.getElementById("editItemAge").value,
      looking_for: document.getElementById("editItemLookingFor").value,
      image_url: imageUrl,
    };

    await fetch(`/api/items/${itemId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    document.getElementById("editModal").classList.add("hidden");
    await loadItems();
    if (!profileView.classList.contains("hidden")) {
      await loadProfile();
    }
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
  await loadItems();
});

init();
