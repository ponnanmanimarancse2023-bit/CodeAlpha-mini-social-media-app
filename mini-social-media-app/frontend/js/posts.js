// ==========================================================================
// posts.js - Feed loading, post card rendering, create/edit/delete/like
// ==========================================================================

// ====== Post Card Rendering ======
function createPostCardHTML(post) {
  const user = getCurrentUser();
  const postUserId = post.user ? post.user._id : null;
  const isOwner = !!(user && postUserId && user._id === postUserId);

  const likesArr = post.likes || [];
  const liked = !!(
    user &&
    likesArr.some((id) => id === user._id || (id && id._id === user._id))
  );
  const likesCount = post.likesCount !== undefined ? post.likesCount : likesArr.length;
  const commentsCount = post.commentsCount !== undefined ? post.commentsCount : 0;

  const avatarHtml = post.user && post.user.profilePicture
    ? `<img src="${escapeHtml(post.user.profilePicture)}" class="avatar" alt="${escapeHtml(post.user.username || '')}">`
    : `<div class="avatar avatar-fallback">${initial(post.user ? post.user.name : '?')}</div>`;

  const imageHtml = post.image
    ? `<div class="post-image-wrap"><img src="${escapeHtml(post.image)}" class="post-image" alt="Post image"></div>`
    : '';

  const ownerActions = isOwner
    ? `
      <button class="icon-btn edit-post-btn" data-id="${post._id}" title="Edit post">✏️</button>
      <button class="icon-btn delete-post-btn" data-id="${post._id}" title="Delete post">🗑️</button>
    `
    : '';

  return `
    <div class="post-card" data-post-id="${post._id}">
      <div class="post-header">
        <a href="profile.html?id=${postUserId || ''}" class="post-user-link">
          ${avatarHtml}
          <div>
            <div class="post-user-name">${escapeHtml(post.user ? post.user.name : 'Unknown')}</div>
            <div class="post-user-username">@${escapeHtml(post.user ? post.user.username : 'unknown')} &middot; ${timeAgo(post.createdAt)}</div>
          </div>
        </a>
        <div class="post-owner-actions">${ownerActions}</div>
      </div>

      <div class="post-content" data-content-view="${post._id}">${escapeHtml(post.content)}</div>

      <div class="post-edit-form hidden" data-edit-form="${post._id}">
        <textarea class="post-edit-textarea" rows="3">${escapeHtml(post.content)}</textarea>
        <div class="post-edit-actions">
          <button class="btn btn-primary btn-sm save-edit-btn" data-id="${post._id}">Save</button>
          <button class="btn btn-outline btn-sm cancel-edit-btn" data-id="${post._id}">Cancel</button>
        </div>
      </div>

      ${imageHtml}

      <div class="post-actions">
        <button class="action-btn like-btn ${liked ? 'liked' : ''}" data-id="${post._id}">
          <span class="like-icon">${liked ? '❤️' : '🤍'}</span>
          <span class="like-count">${likesCount}</span>
        </button>
        <button class="action-btn comment-toggle-btn" data-id="${post._id}">
          💬 <span class="comment-count">${commentsCount}</span>
        </button>
      </div>

      <div class="post-comments hidden" data-comments-section="${post._id}">
        <div class="comments-list" data-comments-list="${post._id}"></div>
        ${user ? `
          <form class="comment-form" data-comment-form="${post._id}">
            <input type="text" class="comment-input" placeholder="Write a comment..." required maxlength="500" />
            <button type="submit" class="btn btn-primary btn-sm">Post</button>
          </form>
        ` : `<p class="muted-text">Log in to comment.</p>`}
      </div>
    </div>
  `;
}

function attachPostCardListeners(container) {
  container.querySelectorAll('.like-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleLikeToggle(btn));
  });

  container.querySelectorAll('.comment-toggle-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleCommentToggle(btn));
  });

  container.querySelectorAll('.edit-post-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const view = document.querySelector(`[data-content-view="${id}"]`);
      const form = document.querySelector(`[data-edit-form="${id}"]`);
      if (view) view.classList.add('hidden');
      if (form) form.classList.remove('hidden');
    });
  });

  container.querySelectorAll('.cancel-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const view = document.querySelector(`[data-content-view="${id}"]`);
      const form = document.querySelector(`[data-edit-form="${id}"]`);
      if (view) view.classList.remove('hidden');
      if (form) form.classList.add('hidden');
    });
  });

  container.querySelectorAll('.save-edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleEditSave(btn));
  });

  container.querySelectorAll('.delete-post-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleDeletePost(btn));
  });

  container.querySelectorAll('.comment-form').forEach((form) => {
    form.addEventListener('submit', (e) => handleCommentSubmit(e));
  });
}

async function handleLikeToggle(btn) {
  if (!isLoggedIn()) {
    showToast('Please log in to like posts', true);
    openAuthModal('login');
    return;
  }
  const id = btn.dataset.id;
  try {
    const data = await apiRequest(`/posts/${id}/like`, { method: 'PUT' });
    btn.classList.toggle('liked', data.liked);
    btn.querySelector('.like-icon').textContent = data.liked ? '❤️' : '🤍';
    btn.querySelector('.like-count').textContent = data.likesCount;
  } catch (err) {
    showToast(err.message, true);
  }
}

async function handleCommentToggle(btn) {
  const id = btn.dataset.id;
  const section = document.querySelector(`[data-comments-section="${id}"]`);
  if (!section) return;
  const willShow = section.classList.contains('hidden');
  section.classList.toggle('hidden');
  if (willShow) {
    await loadComments(id);
  }
}

async function handleEditSave(btn) {
  const id = btn.dataset.id;
  const form = document.querySelector(`[data-edit-form="${id}"]`);
  const textarea = form.querySelector('.post-edit-textarea');
  const newContent = textarea.value.trim();

  if (!newContent) {
    showToast('Post content cannot be empty', true);
    return;
  }

  try {
    const updated = await apiRequest(`/posts/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ content: newContent }),
    });
    const view = document.querySelector(`[data-content-view="${id}"]`);
    view.textContent = updated.content;
    view.classList.remove('hidden');
    form.classList.add('hidden');
    showToast('Post updated');
  } catch (err) {
    showToast(err.message, true);
  }
}

async function handleDeletePost(btn) {
  const id = btn.dataset.id;
  if (!confirm('Delete this post? This cannot be undone.')) return;

  try {
    await apiRequest(`/posts/${id}`, { method: 'DELETE' });
    const card = document.querySelector(`.post-card[data-post-id="${id}"]`);
    if (card) card.remove();
    showToast('Post deleted');
  } catch (err) {
    showToast(err.message, true);
  }
}

// ====== Feed Page ======
async function loadFeed() {
  const feedEl = document.getElementById('feed');
  if (!feedEl) return;

  feedEl.innerHTML = '<p class="muted-text">Loading posts...</p>';

  try {
    const posts = await apiRequest('/posts');
    if (!posts.length) {
      feedEl.innerHTML = '<p class="muted-text">No posts yet. Be the first to share something!</p>';
      return;
    }
    feedEl.innerHTML = posts.map(createPostCardHTML).join('');
    attachPostCardListeners(feedEl);
  } catch (err) {
    feedEl.innerHTML = `<p class="muted-text error-text">Failed to load feed: ${escapeHtml(err.message)}</p>`;
  }
}

function setupCreatePostForm() {
  const form = document.getElementById('create-post-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!isLoggedIn()) {
      showToast('Please log in to post', true);
      openAuthModal('login');
      return;
    }

    const contentInput = document.getElementById('post-content-input');
    const imageInput = document.getElementById('post-image-input');
    const content = contentInput.value.trim();
    const image = imageInput.value.trim();

    if (!content) {
      showToast('Post content cannot be empty', true);
      return;
    }

    try {
      await apiRequest('/posts', {
        method: 'POST',
        body: JSON.stringify({ content, image }),
      });
      contentInput.value = '';
      imageInput.value = '';
      showToast('Post created!');
      loadFeed();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

// Called from app.js after a successful login/register on pages that have a feed
function onAuthSuccess() {
  const createBox = document.getElementById('create-post-box');
  if (createBox) createBox.classList.remove('hidden');
  if (document.getElementById('feed')) loadFeed();
}

document.addEventListener('DOMContentLoaded', () => {
  const createBox = document.getElementById('create-post-box');
  if (createBox) {
    createBox.classList.toggle('hidden', !isLoggedIn());
  }
  setupCreatePostForm();
  loadFeed();
});
