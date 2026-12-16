let currentUserId = 1;
let currentCategory = "Все";
let searchQuery = "";
let isForYouMode = false;
let currentLang = localStorage.getItem("almash_lang") || "ru";
let loadedItemsMap = {};

const TRANSLATIONS = {
  ru: {
    search_placeholder: "Поиск вещей для обмена в Бишкеке...",
    btn_new_account: "+ Аккаунт",
    btn_profile: "👤 Профиль",
    btn_add_listing: "+ Добавить вещь",
    hero_eyebrow: "ЭКО-СООБЩЕСТВО БИШКЕКА",
    hero_title: "Хорошие вещи заслуживают второй жизни.",
    hero_subtitle:
      "Меняйте то, что уже не используете, на то, что нужно прямо сейчас — без денег, прямо в вашем районе Бишкека.",
    hero_cta_browse: "Смотреть вещи →",
    hero_cta_add: "+ Разместить вещь",
    hero_badge: "🌱 0 сом • Только честный бартер",
    cat_eyebrow: "КАТАЛОГ",
    cat_title: "Выбор по категориям",
    cat_all: "Все вещи",
    cat_home: "Для дома",
    cat_electronics: "Электроника",
    cat_clothing: "Одежда",
    cat_books: "Книги и учёба",
    cat_other: "Спорт и другое",
    feed_title: "Свежие находки в Бишкеке",
    feed_subtitle: "Вещи, которые ищут нового владельца",
    mode_all: "Все",
    mode_for_you: "✨ Для вас",
    rec_banner:
      "✨ Умная лента: подбор по вашим лайкам, запросам обмена и району Бишкека.",
    how_eyebrow: "КАК ЭТО РАБОТАЕТ",
    how_title: "Дайте хорошим вещам вторую жизнь",
    how_1_title: "1. Опубликуйте вещь",
    how_1_desc:
      "Загрузите фото из галереи и укажите, что хотели бы получить взамен.",
    how_2_title: "2. Предложите обмен",
    how_2_desc:
      "Выберите подходящую вещь в ленте «Для вас» и отправьте предложение владельцу.",
    how_3_title: "3. Встретьтесь в Бишкеке",
    how_3_desc:
      "Договоритесь о встрече в удобном районе без лишних трат и доставки.",
    footer_text:
      "Платформа осознанного бартерного обмена • Сделано для Бишкека",
    btn_back: "← Назад к ленте",
    tab_my: "Мои вещи",
    tab_saved: "Сохранённые",
    tab_swaps: "Предложения обмена",
    badge_swap: "Готов к обмену",
    want_short: "Хочу:",
    btn_swap: "Обменять",
    empty_list: "Пока здесь ничего нет.",
    empty_swaps: "Входящих предложений обмена пока нет.",
    swap_wants_your: "хочет вашу вещь:",
    swap_offers: "Предлагает:",
    swap_sent_alert: "Предложение обмена отправлено владельцу!",
    confirm_delete: "Точно удалить эту вещь?",
    modal_reg_title: "Новый аккаунт",
    reg_name_ph: "Имя и фамилия",
    reg_user_ph: "Никнейм (например: aisha_kg)",
    reg_submit: "Создать и войти",
    modal_add_title: "Добавить вещь для обмена",
    item_title_ph: "Название вещи (например: Настольная лампа)",
    item_desc_ph: "Описание и особенности",
    item_age_ph: "Срок использования (напр. 6 мес.)",
    item_want_ph: "На что хотите обменять?",
    pick_photo: "📷 Выбрать фото из галереи / файлов",
    item_url_ph: "Или вставьте ссылку на фото (необязательно)",
    btn_publish: "Опубликовать",
    modal_edit_title: "Редактировать вещь",
    pick_new_photo: "📷 Загрузить новое фото из галереи",
    btn_save_changes: "Сохранить изменения",
    modal_swap_title: "Предложить обмен",
    swap_target_label: "Вы хотите получить:",
    swap_offer_ph:
      "Опишите, что предлагаете взамен и в каком районе Бишкека удобно встретиться...",
    btn_send_swap: "Отправить предложение",
    rec_prefix: "Подбор",
  },
  ky: {
    search_placeholder: "Бишкектен алмашуу үчүн буюм издөө...",
    btn_new_account: "+ Аккаунт",
    btn_profile: "👤 Профиль",
    btn_add_listing: "+ Буюм кошуу",
    hero_eyebrow: "БИШКЕКТИН ЭКО-КООМЧУЛУГУ",
    hero_title: "Жакшы буюмдар экинчи өмүргө татыктуу.",
    hero_subtitle:
      "Колдонбой калган буюмдарыңызды азыр керек болгон нерсеге алмаштырыңыз — акчасыз, Бишкектин өз районуңузда.",
    hero_cta_browse: "Буюмдарды көрүү →",
    hero_cta_add: "+ Буюм жайгаштыруу",
    hero_badge: "🌱 0 сом • Ак ниет бартер",
    cat_eyebrow: "КАТАЛОГ",
    cat_title: "Категория боюнча тандоо",
    cat_all: "Бардык буюмдар",
    cat_home: "Үй үчүн",
    cat_electronics: "Электроника",
    cat_clothing: "Кийим-кече",
    cat_books: "Китептер жана окуу",
    cat_other: "Спорт жана башка",
    feed_title: "Бишкектеги жаңы табылгалар",
    feed_subtitle: "Жаңы ээсин күткөн буюмдар",
    mode_all: "Баары",
    mode_for_you: "✨ Сиз үчүн",
    rec_banner:
      "✨ Акылдуу тизме: жактырууларыңыз, алмашуу сурамдарыңыз жана районуңуз боюнча тандалды.",
    how_eyebrow: "КАНТИП ИШТЕЙТ",
    how_title: "Жакшы буюмдарга экинчи өмүр бериңиз",
    how_1_title: "1. Буюмду жарыялаңыз",
    how_1_desc: "Галереядан сүрөт жүктөп, ордуна эмне алгыңыз келерин жазыңыз.",
    how_2_title: "2. Алмашуу сунуштаңыз",
    how_2_desc:
      "«Сиз үчүн» бөлүмүнөн ылайыктуу буюмду тандап, ээсине сунуш жөнөтүңүз.",
    how_3_title: "3. Бишкектен жолугуңуз",
    how_3_desc: "Ашыкча чыгымсыз өзүңүзгө ыңгайлуу райондо жолугуп алмашыңыз.",
    footer_text: "Аң-сезимдүү бартер платформасы • Бишкек үчүн жасалган",
    btn_back: "← Тизмеге кайтуу",
    tab_my: "Менин буюмдарым",
    tab_saved: "Сакталгандар",
    tab_swaps: "Алмашуу сунуштары",
    badge_swap: "Алмашууга даяр",
    want_short: "Ордуна:",
    btn_swap: "Алмашуу",
    empty_list: "Азырынча бул жерде эч нерсе жок.",
    empty_swaps: "Кирүүчү алмашуу сунуштары азырынча жок.",
    swap_wants_your: "сиздин буюмуңузду каалайт:",
    swap_offers: "Сунуштайт:",
    swap_sent_alert: "Алмашуу сунушу ээсине жөнөтүлдү!",
    confirm_delete: "Бул буюмду чын эле өчүрөсүзбү?",
    modal_reg_title: "Жаңы аккаунт",
    reg_name_ph: "Аты-жөнүңүз",
    reg_user_ph: "Никнейм (мисалы: aisha_kg)",
    reg_submit: "Түзүү жана кирүү",
    modal_add_title: "Алмашуу үчүн буюм кошуу",
    item_title_ph: "Буюмдун аталышы (мисалы: Стол чырагы)",
    item_desc_ph: "Сүрөттөмөсү жана өзгөчөлүктөрү",
    item_age_ph: "Колдонуу мөөнөтү (мис. 6 ай)",
    item_want_ph: "Эмнеге алмаштыргыңыз келет?",
    pick_photo: "📷 Галереядан сүрөт тандоо",
    item_url_ph: "Же сүрөткө шилтеме коюңуз (милдеттүү эмес)",
    btn_publish: "Жарыялоо",
    modal_edit_title: "Буюмду түзөтүү",
    pick_new_photo: "📷 Галереядан жаңы сүрөт жүктөө",
    btn_save_changes: "Өзгөртүүлөрдү сактоо",
    modal_swap_title: "Алмашуу сунуштоо",
    swap_target_label: "Сиз алгыңыз келген буюм:",
    swap_offer_ph:
      "Ордуна эмне сунуштайсыз жана Бишкектин кайсы районунда жолугуу ыңгайлуу экенин жазыңыз...",
    btn_send_swap: "Сунушту жөнөтүү",
    rec_prefix: "Сунуш",
  },
  en: {
    search_placeholder: "Search items to swap in Bishkek...",
    btn_new_account: "+ Account",
    btn_profile: "👤 Profile",
    btn_add_listing: "+ Add Listing",
    hero_eyebrow: "BISHKEK ECO COMMUNITY",
    hero_title: "Good things deserve a second life.",
    hero_subtitle:
      "Swap what you no longer use for what you need right now — zero cash, right in your Bishkek neighborhood.",
    hero_cta_browse: "Browse items →",
    hero_cta_add: "+ Add Listing",
    hero_badge: "🌱 0 KGS • Pure peer-to-peer barter",
    cat_eyebrow: "CATALOG",
    cat_title: "Browse by category",
    cat_all: "All items",
    cat_home: "Home & Living",
    cat_electronics: "Electronics",
    cat_clothing: "Clothing",
    cat_books: "Books & Study",
    cat_other: "Sports & Other",
    feed_title: "Fresh finds in Bishkek",
    feed_subtitle: "Pre-loved items looking for their next home",
    mode_all: "All",
    mode_for_you: "✨ For You",
    rec_banner:
      "✨ Smart Feed: ranked by your saved items, swap history, and Bishkek district.",
    how_eyebrow: "HOW IT WORKS",
    how_title: "Keep good things going",
    how_1_title: "1. List an item",
    how_1_desc:
      "Upload a photo from your device and specify what you want in return.",
    how_2_title: "2. Propose a swap",
    how_2_desc:
      "Pick a match from your For You feed and send an exchange offer.",
    how_3_title: "3. Meet in Bishkek",
    how_3_desc: "Meet up locally in your district with zero shipping costs.",
    footer_text: "Conscious barter exchange platform • Made for Bishkek",
    btn_back: "← Back to feed",
    tab_my: "My Items",
    tab_saved: "Saved",
    tab_swaps: "Swap Offers",
    badge_swap: "Open to swap",
    want_short: "Want:",
    btn_swap: "Swap",
    empty_list: "Nothing here yet.",
    empty_swaps: "No incoming swap offers yet.",
    swap_wants_your: "wants your item:",
    swap_offers: "Offers:",
    swap_sent_alert: "Swap offer sent to the owner!",
    confirm_delete: "Are you sure you want to delete this item?",
    modal_reg_title: "New Account",
    reg_name_ph: "Full name",
    reg_user_ph: "Username (e.g. aisha_kg)",
    reg_submit: "Create & Sign In",
    modal_add_title: "Add Item for Swap",
    item_title_ph: "Item title (e.g. Desk Lamp)",
    item_desc_ph: "Description and details",
    item_age_ph: "Usage time (e.g. 6 mos)",
    item_want_ph: "What do you want in return?",
    pick_photo: "📷 Choose photo from gallery / files",
    item_url_ph: "Or paste an image URL (optional)",
    btn_publish: "Publish",
    modal_edit_title: "Edit Item",
    pick_new_photo: "📷 Upload a new photo from gallery",
    btn_save_changes: "Save Changes",
    modal_swap_title: "Propose a Swap",
    swap_target_label: "You want to get:",
    swap_offer_ph:
      "Describe what you offer in return and which Bishkek district works best to meet...",
    btn_send_swap: "Send Offer",
    rec_prefix: "Match",
  },
};

function t(key) {
  return (
    (TRANSLATIONS[currentLang] && TRANSLATIONS[currentLang][key]) ||
    TRANSLATIONS.ru[key] ||
    key
  );
}

function applyTranslations() {
  document.documentElement.lang = currentLang;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    el.textContent = t(key);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-i18n-placeholder");
    el.placeholder = t(key);
  });

  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.lang === currentLang);
  });
}

const userSelect = document.getElementById("currentUserSelect");
const itemsGrid = document.getElementById("itemsGrid");
const feedView = document.getElementById("feedView");
const profileView = document.getElementById("profileView");

async function uploadSelectedFile(fileInput) {
  if (!fileInput.files || !fileInput.files.length) return null;
  const formData = new FormData();
  formData.append("file", fileInput.files[0]);

  const res = await fetch("/api/upload", { method: "POST", body: formData });
  if (!res.ok) return null;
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
  if (selectIdToKeep) userSelect.value = String(selectIdToKeep);
  currentUserId = Number(userSelect.value);
}

async function init() {
  applyTranslations();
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

function shortDistrict(district) {
  return district.replace(" район", " р-н");
}

function renderCards(items, container, showActions = true) {
  if (!items.length) {
    container.innerHTML = `<p style="color:#66756e;">${t("empty_list")}</p>`;
    return;
  }

  container.innerHTML = items
    .map((item) => {
      loadedItemsMap[item.id] = item;
      const isMine = item.owner_id === currentUserId;

      let actionsHtml = "";
      if (isMine) {
        actionsHtml = `
          <div class="card-actions">
            <button class="btn-swap-full" onclick="openEditModal(${item.id})">${t("btn_swap")}</button>
            <button class="btn-icon-sq" onclick="openEditModal(${item.id})" title="Редактировать">✏️</button>
            <button class="btn-icon-sq" onclick="deleteItem(${item.id})" title="Удалить">🗑️</button>
          </div>
        `;
      } else if (showActions) {
        actionsHtml = `
          <div class="card-actions">
            <button class="btn-swap-full" onclick="openSwapModal(${item.id}, '${item.title.replace(/'/g, "\\'")}')">${t("btn_swap")}</button>
          </div>
        `;
      }

      const recBadge =
        isForYouMode && item.rec_reason
          ? `<div class="rec-badge">✨ ${t("rec_prefix")} (${item.rec_score})</div>`
          : "";

      return `
        <article class="card" title="${item.description}">
          <div class="card-img-wrap">
            <img src="${item.image_url}" alt="${item.title}" />
            <span class="img-badge">${t("badge_swap")}</span>
            ${
              showActions
                ? `<button class="save-btn" onclick="toggleSave(${item.id})">${item.is_saved ? "❤️" : "🤍"}</button>`
                : ""
            }
          </div>
          <div class="card-body">
            ${recBadge}
            <div class="card-title-line">${item.title} • ${item.condition}</div>
            <div class="card-sub-line">${t("want_short")} ${item.looking_for} • ${shortDistrict(item.district)}</div>
            ${actionsHtml}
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
  if (!confirm(t("confirm_delete"))) return;
  await fetch(`/api/items/${itemId}?user_id=${currentUserId}`, {
    method: "DELETE",
  });
  await loadItems();
  if (!profileView.classList.contains("hidden")) await loadProfile();
}

async function toggleSave(itemId) {
  await fetch("/api/saved/toggle", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: currentUserId, item_id: itemId }),
  });
  await loadItems();
  if (!profileView.classList.contains("hidden")) await loadProfile();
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
    swapsPanel.innerHTML = `<p style="color:#66756e;">${t("empty_swaps")}</p>`;
  } else {
    swapsPanel.innerHTML = data.incoming_swaps
      .map(
        (s) => `
        <div class="swap-card">
          <p><strong>${s.from_name}</strong> (@${s.from_username}) ${t("swap_wants_your")} <strong>${s.target_title}</strong></p>
          <p style="margin-top:6px;">💬 ${t("swap_offers")} ${s.offered_item_text}</p>
        </div>
      `,
      )
      .join("");
  }
}

// Переключение языков RU / KY / EN
document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    currentLang = btn.dataset.lang;
    localStorage.setItem("almash_lang", currentLang);
    applyTranslations();
    await loadItems();
    if (!profileView.classList.contains("hidden")) await loadProfile();
  });
});

// Режимы ленты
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

// Кнопки Hero
document.getElementById("scrollCatalogBtn").addEventListener("click", () => {
  document
    .getElementById("catalogSection")
    .scrollIntoView({ behavior: "smooth" });
});

document.getElementById("heroAddBtn").addEventListener("click", () => {
  document.getElementById("addPreview").classList.add("hidden");
  document.getElementById("addModal").classList.remove("hidden");
});

// Регистрация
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
      alert(err.detail || "Error");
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
  if (!profileView.classList.contains("hidden")) await loadProfile();
});

document.getElementById("searchInput").addEventListener("input", async (e) => {
  searchQuery = e.target.value;
  await loadItems();
});

document.querySelectorAll(".cat-card").forEach((btn) => {
  btn.addEventListener("click", async () => {
    document
      .querySelectorAll(".cat-card")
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
    if (!profileView.classList.contains("hidden")) await loadProfile();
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
  alert(t("swap_sent_alert"));
  await loadItems();
});

init();
