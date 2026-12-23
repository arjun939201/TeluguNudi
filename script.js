const state = {
  space: {},
  drawers: [],
  posts: [],
  openDrawers: new Set(),
  searchQuery: "",
  activePostId: null
};

const elements = {
  brandHome: document.getElementById("brand-home"),
  spaceTitle: document.getElementById("space-title"),
  spaceSubtitle: document.getElementById("space-subtitle"),
  searchBox: document.getElementById("search-box"),
  searchInput: document.getElementById("search-input"),
  listView: document.getElementById("list-view"),
  drawersMenuList: document.getElementById("drawers-menu-list"),
  postView: document.getElementById("post-view"),
  backBtn: document.getElementById("back-btn"),
  postDrawerTag: document.getElementById("post-drawer-tag"),
  postDate: document.getElementById("post-date"),
  postAuthor: document.getElementById("post-author"),
  postTitle: document.getElementById("post-title"),
  postBody: document.getElementById("post-body"),
  postTags: document.getElementById("post-tags")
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
    handleRouteFromHash();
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

        postEl.querySelector(".post-title").addEventListener("click", () => openPostPage(post, true));
        postEl.querySelector(".read-btn").addEventListener("click", () => openPostPage(post, true));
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

function openPostPage(post, pushHistory = true) {
  state.activePostId = post.id;
  state.openDrawers.add(post.drawer);

  elements.postDrawerTag.textContent = getDrawerName(post.drawer);
  elements.postDate.textContent = `${formatDate(post.date)} · ${post.readTime || "3 నిమిషాలు"}`;
  elements.postAuthor.textContent = post.author ? `రచన: ${post.author}` : "";
  elements.postTitle.textContent = post.title;

  const paragraphs = Array.isArray(post.content) ? post.content : [post.content];
  elements.postBody.innerHTML = paragraphs.map((p) => `<p>${p}</p>`).join("");

  elements.postTags.innerHTML = (post.tags || [])
    .map((tag) => `<span class="tag">#${tag}</span>`)
    .join("");

  elements.listView.classList.add("hidden");
  elements.searchBox.classList.add("hidden");
  elements.postView.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "instant" });

  if (pushHistory) {
    history.pushState({ postId: post.id }, "", `#post/${encodeURIComponent(post.id)}`);
  }
}

function showListView(pushHistory = true) {
  state.activePostId = null;
  elements.postView.classList.add("hidden");
  elements.listView.classList.remove("hidden");
  elements.searchBox.classList.remove("hidden");
  renderMenuList();

  if (pushHistory && window.location.hash) {
    history.pushState({}, "", window.location.pathname + window.location.search);
  }
}

function handleRouteFromHash() {
  const hash = window.location.hash || "";
  if (hash.startsWith("#post/")) {
    const id = decodeURIComponent(hash.slice(6));
    const found = state.posts.find((p) => p.id === id);
    if (found) {
      openPostPage(found, false);
      return;
    }
  }
  showListView(false);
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

  elements.backBtn.addEventListener("click", () => {
    if (window.location.hash.startsWith("#post/")) {
      history.back();
    } else {
      showListView(true);
    }
  });

  elements.brandHome.addEventListener("click", () => {
    if (state.activePostId) {
      showListView(true);
    }
  });

  window.addEventListener("popstate", handleRouteFromHash);
  window.addEventListener("hashchange", handleRouteFromHash);
}

init();
