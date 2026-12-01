(() => {
  const API = 'https://bkthkrdazkxulhcqhees.supabase.co/rest/v1/rpc/site_engagement';
  const KEY = 'sb_publishable_nRxSJLbu9Oo6gdotavFGiA_fDzQTIMh';
  const views = document.getElementById('view-count');
  const count = document.getElementById('like-count');
  const button = document.getElementById('like-button');
  const status = document.getElementById('engagement-status');
  if (!API) { status.textContent = 'Counters not configured yet.'; return; }
  let id, liked = false;
  async function request(action, extra = {}) {
    const response = await fetch(API, {
      method: 'POST', headers: { 'Content-Type': 'application/json', apikey: KEY },
      body: JSON.stringify({ p_action: action, p_id: id, p_liked: extra.liked ?? null }), cache: 'no-store'
    });
    if (!response.ok) throw new Error('Counter request failed');
    const data = await response.json();
    views.textContent = Number(data.views).toLocaleString('en-US');
    liked = data.liked;
    button.setAttribute('aria-pressed', String(liked));
    button.firstChild.textContent = liked ? '♥ Liked · ' : '♡ Like · ';
    count.textContent = Number(data.likes).toLocaleString('en-US');
  }
  async function init() {
    try {
      id = localStorage.getItem('engagement-id-v1');
      if (!id) { id = crypto.randomUUID(); localStorage.setItem('engagement-id-v1', id); }
      await request('view');
      button.disabled = false;
    } catch { status.textContent = 'Counters temporarily unavailable.'; }
  }
  button.addEventListener('click', async () => {
    button.disabled = true;
    try { await request('like', { liked: !liked }); status.textContent = ''; }
    catch { status.textContent = 'Could not save your like. Please try again.'; }
    finally { button.disabled = false; }
  });
  init();
})();