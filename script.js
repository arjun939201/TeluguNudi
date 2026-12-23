const state = {
  space: {},
  drawers: [],
  posts: [],
  openDrawers: new Set(),
  searchQuery: ""
};

const elements = {
  spaceTitle: document.getElementById("space-title"),
  spaceSubtitle: document.getElementById("space-subtitle"),
  drawersMenuList: document.getElementById("drawers-menu-list"),
  searchInput: document.getElementById("search-input"),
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

    elements.spaceTitle.textContent = "తెలుగు నుడి";
    if (state.space.subtitle) {
      elements.spaceSubtitle.textContent = state.space.subtitle;
    }

    renderMenuList();
    bindEvents();
  } catch (err) {
    elements.drawersMenuList.innerHTML = `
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

function renderMenuList() {
  const query = state.searchQuery.trim().toLowerCase();
  let totalMatched = 0;

  elements.drawersMenuList.innerHTML = "";

  state.drawers.forEach((drawer) => {
    const drawerPosts = state.posts.filter(
      (p) => p.drawer === drawer.id && matchesSearch(p, query)
    );

    totalMatched += drawerPosts.length;

    if (query && drawerPosts.length === 0) {
      return;
    }

    const isOpen = query ? true : state.openDrawers.has(drawer.id);

    const item = document.createElement("div");
    item.className = `drawer-menu-item ${isOpen ? "open" : ""}`;

    const headerBtn = document.createElement("button");
    headerBtn.className = "drawer-menu-header";
    headerBtn.setAttribute("aria-expanded", String(isOpen));
    headerBtn.innerHTML = `
      <div class="drawer-menu-left">
        <span class="drawer-icon">${drawer.icon || "📁"}</span>
        <div>
          <div class="drawer-name">${drawer.name}</div>
          <div class="drawer-desc">${drawer.description || ""}</div>
        </div>
      </div>
      <div class="drawer-menu-right">
        <span class="pill">${drawerPosts.length}</span>
        <span class="chevron">&#9662;</span>
      </div>
    `;

    headerBtn.addEventListener("click", () => {
      if (state.openDrawers.has(drawer.id)) {
        state.openDrawers.delete(drawer.id);
      } else {
        state.openDrawers.add(drawer.id);
      }
      renderMenuList();
    });

    const dropdown = document.createElement("div");
    dropdown.className = "drawer-dropdown";

    if (drawerPosts.length === 0) {
      dropdown.innerHTML = `<p class="muted-text">ఈ సొరుగులో అనుపలు లేవు.</p>`;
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
        dropdown.appendChild(postEl);
      });
    }

    item.appendChild(headerBtn);
    item.appendChild(dropdown);
    elements.drawersMenuList.appendChild(item);
  });

  if (query && totalMatched === 0) {
    elements.drawersMenuList.innerHTML = `
      <div class="empty-state">
        <p>"${state.searchQuery}" కు సరిపోయే అనుపలు కనబడలేదు.</p>
      </div>
    `;
  }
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
    renderMenuList();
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
