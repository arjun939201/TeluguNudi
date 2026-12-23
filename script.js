const state = {
  space: {},
  drawers: [],
  posts: [],
  activeDrawer: "all",
  searchQuery: "",
  sortBy: "newest"
};

const elements = {
  spaceTitle: document.getElementById("space-title"),
  spaceSubtitle: document.getElementById("space-subtitle"),
  totalCount: document.getElementById("total-count"),
  drawerList: document.getElementById("drawer-list"),
  drawerCardsGrid: document.getElementById("drawer-cards-grid"),
  activeDrawerTitle: document.getElementById("active-drawer-title"),
  activeDrawerDesc: document.getElementById("active-drawer-desc"),
  postsFeed: document.getElementById("posts-feed"),
  searchInput: document.getElementById("search-input"),
  sortSelect: document.getElementById("sort-select"),
  sidebar: document.getElementById("drawer-sidebar"),
  mobileToggle: document.getElementById("mobile-drawer-toggle"),
  modal: document.getElementById("post-modal"),
  modalBackdrop: document.getElementById("modal-backdrop"),
  modalClose: document.getElementById("modal-close"),
  modalDrawer: document.getElementById("modal-drawer"),
  modalDate: document.getElementById("modal-date"),
  modalTitle: document.getElementById("modal-title"),
  modalAuthor: document.getElementById("modal-author"),
  modalBody: document.getElementById("modal-body"),
  modalTags: document.getElementById("modal-tags")
};

async function init() {
  try {
    const response = await fetch("posts.json");
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();

    state.space = data.space || {};
    state.drawers = data.drawers || [];
    state.posts = data.posts || [];

    if (state.space.title) elements.spaceTitle.textContent = state.space.title;
    if (state.space.subtitle) elements.spaceSubtitle.textContent = state.space.subtitle;

    renderDrawers();
    renderPosts();
    bindEvents();
  } catch (err) {
    elements.postsFeed.innerHTML = `
      <div class="empty-state">
        <h3>posts.json లోడ్ కాలేదు</h3>
        <p>స్థానిక సర్వర్ (ఉదాహరణకు: <code>python -m http.server</code>) ద్వారా తెరవండి.</p>
      </div>
    `;
  }
}

function getDrawerName(drawerId) {
  const found = state.drawers.find((d) => d.id === drawerId);
  return found ? found.name : drawerId;
}

function selectDrawer(drawerId) {
  state.activeDrawer = drawerId;
  elements.sidebar.classList.remove("open");
  renderDrawers();
  renderPosts();
}

function renderDrawers() {
  elements.totalCount.textContent = state.posts.length;

  const allMeta = {
    id: "all",
    name: "అన్ని అనుపలు",
    icon: "🗂️",
    description: "అన్ని సొరుగులలోని అనుపలు",
    count: state.posts.length
  };

  const items = [
    allMeta,
    ...state.drawers.map((drawer) => ({
      id: drawer.id,
      name: drawer.name,
      icon: drawer.icon || "📁",
      description: drawer.description || "",
      count: state.posts.filter((p) => p.drawer === drawer.id).length
    }))
  ];

  // Render Sidebar List
  elements.drawerList.innerHTML = "";
  items.forEach((item) => {
    const btn = document.createElement("button");
    btn.className = `drawer-item ${state.activeDrawer === item.id ? "active" : ""}`;
    btn.innerHTML = `
      <span class="drawer-item-label">
        <span>${item.icon}</span>
        <span>${item.name}</span>
      </span>
      <span class="pill">${item.count}</span>
    `;
    btn.addEventListener("click", () => selectDrawer(item.id));
    elements.drawerList.appendChild(btn);
  });

  // Render Drawer Cards Grid Menu
  elements.drawerCardsGrid.innerHTML = "";
  items.forEach((item) => {
    const card = document.createElement("button");
    card.className = `drawer-card-btn ${state.activeDrawer === item.id ? "active" : ""}`;
    card.innerHTML = `
      <div class="drawer-card-top">
        <span class="drawer-card-icon">${item.icon}</span>
        <span class="pill">${item.count}</span>
      </div>
      <div class="drawer-card-title">${item.name}</div>
      <div class="drawer-card-sub">${item.description}</div>
    `;
    card.addEventListener("click", () => selectDrawer(item.id));
    elements.drawerCardsGrid.appendChild(card);
  });
}

function getFilteredPosts() {
  const query = state.searchQuery.trim().toLowerCase();

  return state.posts
    .filter((post) => {
      const matchesDrawer = state.activeDrawer === "all" || post.drawer === state.activeDrawer;
      if (!matchesDrawer) return false;

      if (!query) return true;
      const inTitle = post.title.toLowerCase().includes(query);
      const inExcerpt = post.excerpt.toLowerCase().includes(query);
      const inTags = (post.tags || []).some((t) => t.toLowerCase().includes(query));
      return inTitle || inExcerpt || inTags;
    })
    .sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);
      return state.sortBy === "newest" ? dateB - dateA : dateA - dateB;
    });
}

function renderPosts() {
  if (state.activeDrawer === "all") {
    elements.activeDrawerTitle.textContent = "అన్ని అనుపలు";
    elements.activeDrawerDesc.textContent = "అన్ని సొరుగులలోని అనుపలు చూపబడుతున్నాయి";
  } else {
    const drawer = state.drawers.find((d) => d.id === state.activeDrawer);
    elements.activeDrawerTitle.textContent = drawer ? drawer.name : "సొరుగు";
    elements.activeDrawerDesc.textContent = drawer ? drawer.description : "";
  }

  const filtered = getFilteredPosts();

  if (filtered.length === 0) {
    elements.postsFeed.innerHTML = `
      <div class="empty-state">
        <p>ఈ సొరుగులో అనుపలు ఏవీ కనబడలేదు.</p>
      </div>
    `;
    return;
  }

  elements.postsFeed.innerHTML = "";

  filtered.forEach((post) => {
    const card = document.createElement("article");
    card.className = "post-card";

    const tagsHtml = (post.tags || [])
      .map((tag) => `<span class="tag">#${tag}</span>`)
      .join("");

    card.innerHTML = `
      <div class="post-meta">
        <span class="drawer-tag">${getDrawerName(post.drawer)}</span>
        <span class="muted-text">${formatDate(post.date)} &middot; ${post.readTime || "3 min read"}</span>
      </div>
      <h3 class="post-title">${post.title}</h3>
      <p class="post-excerpt">${post.excerpt}</p>
      <div class="post-footer">
        <div class="tag-row">${tagsHtml}</div>
        <button class="read-btn">పూర్తి అనుప చదవండి &rarr;</button>
      </div>
    `;

    card.querySelector(".post-title").addEventListener("click", () => openModal(post));
    card.querySelector(".read-btn").addEventListener("click", () => openModal(post));

    elements.postsFeed.appendChild(card);
  });
}

function openModal(post) {
  elements.modalDrawer.textContent = getDrawerName(post.drawer);
  elements.modalDate.textContent = `${formatDate(post.date)} · ${post.readTime || "3 min read"}`;
  elements.modalTitle.textContent = post.title;
  elements.modalAuthor.textContent = post.author ? `రచన: ${post.author}` : "";

  const paragraphs = Array.isArray(post.content) ? post.content : [post.content];
  elements.modalBody.innerHTML = paragraphs.map((p) => `<p>${p}</p>`).join("");

  elements.modalTags.innerHTML = (post.tags || [])
    .map((tag) => `<span class="tag">#${tag}</span>`)
    .join("");

  elements.modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  elements.modal.classList.add("hidden");
  document.body.style.overflow = "";
}

function formatDate(dateStr) {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("te-IN", {
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

function bindEvents() {
  elements.searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderPosts();
  });

  elements.sortSelect.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderPosts();
  });

  elements.mobileToggle.addEventListener("click", () => {
    elements.sidebar.classList.toggle("open");
  });

  elements.modalClose.addEventListener("click", closeModal);
  elements.modalBackdrop.addEventListener("click", closeModal);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !elements.modal.classList.contains("hidden")) {
      closeModal();
    }
  });
}

init();
