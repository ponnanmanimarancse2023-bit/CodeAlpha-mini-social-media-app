// ==========================================================================
// profile.js - Loads and renders a user's profile page (profile.html)
// ==========================================================================

function getQueryParam(name) {
  const params = new URLSearchParams(window.location.search);
  return params.get(name);
}

async function loadProfile() {
  const userId = getQueryParam('id');
  const container = document.getElementById('profile-container');

  if (!userId) {
    if (container) container.innerHTML = '<p class="muted-text error-text">No user specified.</p>';
    return;
  }

  try {
    const user = await apiRequest(`/users/${userId}`);
    renderProfile(user);
    setupFollowButton(user._id);
    renderProfilePosts(user.posts || []);
    setupEditProfileForm(user);
  } catch (err) {
    if (container) {
      container.innerHTML = `<p class="muted-text error-text">Failed to load profile: ${escapeHtml(err.message)}</p>`;
    }
  }
}

function renderProfile(user) {
  const currentUser = getCurrentUser();
  const isOwner = !!(currentUser && currentUser._id === user._id);

  document.getElementById('profile-name').textContent = user.name;
  document.getElementById('profile-username').textContent = `@${user.username}`;
  document.getElementById('profile-bio').textContent = user.bio || 'No bio yet.';
  document.getElementById('followers-count').textContent = user.followersCount;
  document.getElementById('following-count').textContent = user.followingCount;
  document.getElementById('posts-count').textContent = (user.posts || []).length;

  const avatarEl = document.getElementById('profile-avatar');
  if (user.profilePicture) {
    avatarEl.innerHTML = `<img src="${escapeHtml(user.profilePicture)}" alt="${escapeHtml(user.username)}">`;
    avatarEl.classList.remove('avatar-fallback');
  } else {
    avatarEl.textContent = initial(user.name);
    avatarEl.classList.add('avatar-fallback');
  }

  const editBtn = document.getElementById('edit-profile-btn');
  if (editBtn) {
    editBtn.classList.toggle('hidden', !isOwner);
  }

  document.title = `${user.name} (@${user.username}) · Mini Social`;
}

function renderProfilePosts(posts) {
  const feedEl = document.getElementById('profile-feed');
  if (!feedEl) return;

  if (!posts.length) {
    feedEl.innerHTML = '<p class="muted-text">No posts yet.</p>';
    return;
  }

  feedEl.innerHTML = posts.map(createPostCardHTML).join('');
  attachPostCardListeners(feedEl);
}

function setupEditProfileForm(user) {
  const editBtn = document.getElementById('edit-profile-btn');
  const modal = document.getElementById('edit-profile-modal');
  if (!editBtn || !modal) return;

  // Avoid attaching duplicate listeners if loadProfile() is called more than once
  if (editBtn.dataset.bound === 'true') return;
  editBtn.dataset.bound = 'true';

  editBtn.addEventListener('click', () => {
    document.getElementById('edit-name-input').value = user.name;
    document.getElementById('edit-bio-input').value = user.bio || '';
    document.getElementById('edit-picture-input').value = user.profilePicture || '';
    modal.classList.add('show');
  });

  document.getElementById('edit-profile-close').addEventListener('click', () => {
    modal.classList.remove('show');
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('show');
  });

  document.getElementById('edit-profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('edit-name-input').value.trim();
    const bio = document.getElementById('edit-bio-input').value.trim();
    const profilePicture = document.getElementById('edit-picture-input').value.trim();

    if (!name) {
      showToast('Name cannot be empty', true);
      return;
    }

    try {
      const updated = await apiRequest('/users/profile', {
        method: 'PUT',
        body: JSON.stringify({ name, bio, profilePicture }),
      });
      setCurrentUser({ ...getCurrentUser(), ...updated });
      showToast('Profile updated');
      modal.classList.remove('show');
      renderNavbar();
      loadProfile();
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  loadProfile();
});
