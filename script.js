const state = {
  space: {},
  drawers: [],
  posts: [],
  openDrawers: new Set(["imuralu"]),
  searchQuery: "",
  sortBy: "newest"
};

const elements = {
  spaceTitle: document.getElementById("space-title"),
  spaceSubtitle: document.getElementById("space-subtitle"),
  summaryText: document.getElementById("summary-text"),
  drawersContainer: document.getElementById("drawers-container"),
  searchInput: document.getElementById("search-input"),
  sortSelect: document.getElementById("sort-select"),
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
    const response = await fetch("posts.json?v=" + Date.now());
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();

    state.space = data.space || {};
    state.drawers = data.drawers || [];
    state.posts = data.posts || [];

    // Always keep "తెలుగు నుడి" unless explicitly changed
    elements.spaceTitle.textContent = "తెలుగు నుడి";
    if (state.space.subtitle) {
      elements.spaceSubtitle.textContent = state.space.subtitle;
    }

    if (state.drawers.length > 0 && state.openDrawers.size === 0) {
      state.openDrawers.add(state.drawers[0].id);
    }

    renderDrawers();
    bindEvents();
  } catch (err) {
    elements.drawersContainer.innerHTML = `
      <div class="empty-state">
        <h3>posts.json లోడ్ కాలేదు</h3>
        <p>దయచేసి posts.json ఫైల్ సరిగ్గా ఉందో లేదో చూడండి.</p>
      </div>
    `;
  }
}

function getDrawerName(drawerId) {
  const found = state.drawers.find((d) => d.id === drawerId);
  return found ? found.name : drawerId;
}

function matchesSearch(post, query) {
  if (!query) return true;
  const inTitle = post.title.toLowerCase().includes(query);
  const inExcerpt = post.excerpt.toLowerCase().includes(query);
  const inTags = (post.tags || []).some((t) => t.toLowerCase().includes(query));
  return inTitle || inExcerpt || inTags;
}

function renderDrawers() {
  const query = state.searchQuery.trim().toLowerCase();
  let totalMatched = 0;

  elements.drawersContainer.innerHTML = "";

  state.drawers.forEach((drawer, index) => {
    const drawerPosts = state.posts
      .filter((p) => p.drawer === drawer.id && matchesSearch(p, query))
      .sort((a, b) => {
        const dateA = new Date(a.date);
        const dateB = new Date(b.date);
        return state.sortBy === "newest" ? dateB - dateA : dateA - dateB;
      });

    totalMatched += drawerPosts.length;

    // If searching, hide drawers with 0 matches; otherwise show all drawers
    if (query && drawerPosts.length === 0) {
      return;
    }

    const isOpen = query ? true : state.openDrawers.has(drawer.id);

    const card = document.createElement("div");
    card.className = `drawer-card ${isOpen ? "open" : ""}`;

    const toggleBtn = document.createElement("button");
    toggleBtn.className = "drawer-toggle";
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
    toggleBtn.innerHTML = `
      <div class="drawer-title-group">
        <span class="drawer-icon">${drawer.icon || "📁"}</span>
        <div>
          <div class="drawer-name">${drawer.name}</div>
          <div class="drawer-desc">${drawer.description || ""}</div>
        </div>
      </div>
      <div class="drawer-right">
        <span class="pill">${drawerPosts.length}</span>
        <span class="chevron">&#9662;</span>
      </div>
    `;

    toggleBtn.addEventListener("click", () => {
      if (state.openDrawers.has(drawer.id)) {
        state.openDrawers.delete(drawer.id);
      } else {
        state.openDrawers.add(drawer.id);
      }
      renderDrawers();
    });

    const panel = document.createElement("div");
    panel.className = "drawer-panel";

    if (drawerPosts.length === 0) {
      panel.innerHTML = `<p class="muted-text">ఈ సొరుగులో అనుపలు లేవు.</p>`;
    } else {
      drawerPosts.forEach((post) => {
        const postEl = document.createElement("article");
        postEl.className = "post-card";

        const tagsHtml = (post.tags || [])
          .map((tag) => `<span class="tag">#${tag}</span>`)
          .join("");

        postEl.innerHTML = `
          <div class="post-meta">
            <span class="muted-text">${formatDate(post.date)} &middot; ${post.readTime || "3 నిమిషాలు"}</span>
          </div>
          <h3 class="post-title">${post.title}</h3>
          <p class="post-excerpt">${post.excerpt}</p>
          <div class="post-footer">
            <div class="tag-row">${tagsHtml}</div>
            <button class="read-btn">పూర్తి అనుప చదవండి &rarr;</button>
          </div>
        `;

        postEl.querySelector(".post-title").addEventListener("click", () => openModal(post));
        postEl.querySelector(".read-btn").addEventListener("click", () => openModal(post));
        panel.appendChild(postEl);
      });
    }

    card.appendChild(toggleBtn);
    card.appendChild(panel);
    elements.drawersContainer.appendChild(card);
  });

  if (query && totalMatched === 0) {
    elements.drawersContainer.innerHTML = `
      <div class="empty-state">
        <p>"${state.searchQuery}" కు సరిపోయే అనుపలు కనబడలేదు.</p>
      </div>
    `;
  }

  elements.summaryText.textContent = `మొత్తం ${state.drawers.length} సొరుగులు · ${totalMatched} అనుపలు`;
}

function openModal(post) {
  elements.modalDrawer.textContent = getDrawerName(post.drawer);
  elements.modalDate.textContent = `${formatDate(post.date)} · ${post.readTime || "3 నిమిషాలు"}`;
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
    renderDrawers();
  });

  elements.sortSelect.addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    renderDrawers();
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
