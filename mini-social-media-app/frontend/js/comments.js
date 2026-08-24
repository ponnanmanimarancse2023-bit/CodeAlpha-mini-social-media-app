// ==========================================================================
// comments.js - Loading, rendering, adding and deleting comments
// ==========================================================================

async function loadComments(postId) {
  const listEl = document.querySelector(`[data-comments-list="${postId}"]`);
  if (!listEl) return;

  listEl.innerHTML = '<p class="muted-text">Loading comments...</p>';

  try {
    const comments = await apiRequest(`/comments/${postId}`);
    if (!comments.length) {
      listEl.innerHTML = '<p class="muted-text">No comments yet. Be the first to comment!</p>';
      return;
    }
    listEl.innerHTML = comments.map(createCommentHTML).join('');
    attachCommentListeners(listEl);
  } catch (err) {
    listEl.innerHTML = `<p class="muted-text error-text">Failed to load comments</p>`;
  }
}

function createCommentHTML(comment) {
  const user = getCurrentUser();
  const isOwner = !!(user && comment.user && user._id === comment.user._id);

  const avatarHtml = comment.user && comment.user.profilePicture
    ? `<img src="${escapeHtml(comment.user.profilePicture)}" class="avatar avatar-sm" alt="">`
    : `<div class="avatar avatar-sm avatar-fallback">${initial(comment.user ? comment.user.name : '?')}</div>`;

  return `
    <div class="comment-item" data-comment-id="${comment._id}">
      ${avatarHtml}
      <div class="comment-body">
        <div class="comment-meta">
          <span class="comment-author">${escapeHtml(comment.user ? comment.user.name : 'Unknown')}</span>
          <span class="comment-time">${timeAgo(comment.createdAt)}</span>
        </div>
        <div class="comment-text">${escapeHtml(comment.text)}</div>
      </div>
      ${isOwner ? `<button class="icon-btn delete-comment-btn" data-id="${comment._id}" title="Delete comment">🗑️</button>` : ''}
    </div>
  `;
}

function attachCommentListeners(container) {
  container.querySelectorAll('.delete-comment-btn').forEach((btn) => {
    btn.addEventListener('click', () => handleDeleteComment(btn));
  });
}

async function handleDeleteComment(btn) {
  const id = btn.dataset.id;
  if (!confirm('Delete this comment?')) return;

  try {
    await apiRequest(`/comments/${id}`, { method: 'DELETE' });
    const item = document.querySelector(`.comment-item[data-comment-id="${id}"]`);
    const postCard = item ? item.closest('.post-card') : null;
    if (item) item.remove();
    if (postCard) {
      const countEl = postCard.querySelector('.comment-count');
      if (countEl) {
        const current = parseInt(countEl.textContent, 10) || 0;
        countEl.textContent = Math.max(0, current - 1);
      }
    }
    showToast('Comment deleted');
  } catch (err) {
    showToast(err.message, true);
  }
}

async function handleCommentSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const postId = form.dataset.commentForm;
  const input = form.querySelector('.comment-input');
  const text = input.value.trim();

  if (!text) return;

  try {
    await apiRequest(`/comments/${postId}`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    input.value = '';
    await loadComments(postId);

    const postCard = form.closest('.post-card');
    if (postCard) {
      const countEl = postCard.querySelector('.comment-count');
      if (countEl) {
        const current = parseInt(countEl.textContent, 10) || 0;
        countEl.textContent = current + 1;
      }
    }
  } catch (err) {
    showToast(err.message, true);
  }
}
