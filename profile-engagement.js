(() => {
  const SUPABASE_URL = 'https://bkthkrdazkxulhcqhees.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_nRxSJLbu9Oo6gdotavFGiA_fDzQTIMh';
  const LIKE_KEY = 'guangyin-profile-liked';

  async function rpc(name, body = {}) {
    const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method:'POST',
      headers:{
        'apikey':SUPABASE_KEY,
        'Authorization':`Bearer ${SUPABASE_KEY}`,
        'Content-Type':'application/json',
        'Accept':'application/json'
      },
      body:JSON.stringify(body)
    });
    if (!response.ok) throw new Error(`Supabase request failed: ${response.status}`);
    return response.json();
  }

  function firstResult(value) {
    return Array.isArray(value) ? value[0] : value;
  }

  function initialize() {
    const header = document.querySelector('header');
    if (!header) return;

    const engagement = document.createElement('div');
    engagement.className = 'profile-engagement';
    engagement.innerHTML = `
      <span class="profile-stat" title="Profile views">👁 <span id="profile-views">—</span> views</span>
      <button type="button" class="profile-like" id="profile-like" aria-pressed="false">
        <span aria-hidden="true">♡</span>
        <span id="profile-likes">—</span>
        <span>likes</span>
      </button>
    `;
    header.appendChild(engagement);

    const viewElement = document.getElementById('profile-views');
    const likeElement = document.getElementById('profile-likes');
    const likeButton = document.getElementById('profile-like');
    let liked = localStorage.getItem(LIKE_KEY) === 'true';

    function format(value) {
      return Number(value || 0).toLocaleString();
    }

    function display(stats) {
      const result = firstResult(stats) || {};
      viewElement.textContent = format(result.views);
      likeElement.textContent = format(result.likes);
    }

    function updateLikeUI() {
      likeButton.classList.toggle('active', liked);
      likeButton.setAttribute('aria-pressed', String(liked));
      likeButton.querySelector('[aria-hidden]').textContent = liked ? '♥' : '♡';
      likeButton.setAttribute('aria-label', liked ? 'Unlike profile' : 'Like profile');
    }

    async function loadStats() {
      try { display(await rpc('get_profile_stats')); }
      catch (error) {
        console.warn('Unable to load shared profile stats.', error);
        viewElement.textContent = '—';
        likeElement.textContent = '—';
      }
    }

    updateLikeUI();
    loadStats();

    rpc('increment_profile_views').then(loadStats).catch((error) => {
      console.warn('Unable to increment shared profile views.', error);
    });

    likeButton.addEventListener('click', async () => {
      likeButton.disabled = true;
      const nextLiked = !liked;

      try {
        liked = nextLiked;
        localStorage.setItem(LIKE_KEY, String(liked));
        updateLikeUI();
        display(await rpc(liked ? 'increment_profile_likes' : 'decrement_profile_likes'));
      } catch (error) {
        liked = !nextLiked;
        localStorage.setItem(LIKE_KEY, String(liked));
        updateLikeUI();
        console.warn('Unable to update shared profile likes.', error);
      } finally {
        likeButton.disabled = false;
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
  } else {
    initialize();
  }
})();
