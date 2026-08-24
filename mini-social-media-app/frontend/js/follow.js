// ==========================================================================
// follow.js - Follow / unfollow button logic used on the profile page
// ==========================================================================

async function fetchFollowStatus(userId) {
  try {
    const data = await apiRequest(`/follow/${userId}/status`);
    return data.isFollowing;
  } catch (err) {
    return false;
  }
}

async function setupFollowButton(profileUserId) {
  const btn = document.getElementById('follow-btn');
  if (!btn) return;

  const currentUser = getCurrentUser();

  // Not logged in: show a "Follow" button that opens the login modal
  if (!currentUser) {
    btn.classList.remove('hidden');
    btn.textContent = 'Follow';
    btn.classList.add('btn-primary');
    btn.addEventListener('click', () => {
      showToast('Please log in to follow users', true);
      openAuthModal('login');
    });
    return;
  }

  // Viewing your own profile: hide the follow button
  if (currentUser._id === profileUserId) {
    btn.classList.add('hidden');
    return;
  }

  btn.classList.remove('hidden');

  const isFollowing = await fetchFollowStatus(profileUserId);
  renderFollowButtonState(btn, isFollowing);

  btn.addEventListener('click', async () => {
    const currentlyFollowing = btn.dataset.following === 'true';
    try {
      if (currentlyFollowing) {
        await apiRequest(`/follow/${profileUserId}`, { method: 'DELETE' });
        renderFollowButtonState(btn, false);
        updateFollowerCount(-1);
        showToast('Unfollowed');
      } else {
        await apiRequest(`/follow/${profileUserId}`, { method: 'POST' });
        renderFollowButtonState(btn, true);
        updateFollowerCount(1);
        showToast('Following!');
      }
    } catch (err) {
      showToast(err.message, true);
    }
  });
}

function renderFollowButtonState(btn, isFollowing) {
  btn.dataset.following = isFollowing ? 'true' : 'false';
  btn.textContent = isFollowing ? 'Unfollow' : 'Follow';
  btn.classList.toggle('btn-outline', isFollowing);
  btn.classList.toggle('btn-primary', !isFollowing);
}

function updateFollowerCount(delta) {
  const el = document.getElementById('followers-count');
  if (!el) return;
  const current = parseInt(el.textContent, 10) || 0;
  el.textContent = Math.max(0, current + delta);
}
