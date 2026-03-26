(function () {
  'use strict';

  let minerBtn = null;
  let minerPanel = null;

  function getVideoId() {
    const url = new URL(window.location.href);
    return url.searchParams.get('v');
  }

  function removePanel() {
    if (minerPanel) {
      minerPanel.remove();
      minerPanel = null;
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showPanel(content) {
    removePanel();
    minerPanel = document.createElement('div');
    minerPanel.id = 'miner-panel';
    minerPanel.innerHTML = content;
    minerPanel.querySelector('.miner-close').addEventListener('click', removePanel);
    document.body.appendChild(minerPanel);
  }

  function showLoading() {
    showPanel(`
      <div class="miner-header">
        <span class="miner-title">Comment Miner</span>
        <button class="miner-close">×</button>
      </div>
      <div class="miner-body">
        <div class="miner-loading">
          <div class="miner-spinner"></div>
          Fetching and analyzing comments...
        </div>
      </div>
    `);
  }

  function showResults(data) {
    const section = (title, items, isQuote = false) => {
      if (!items || items.length === 0) return '';
      const listItems = items.map(item => {
        if (typeof item === 'object') {
          return `<li><strong>${escapeHtml(item.theme)}</strong> — <em>"${escapeHtml(item.example)}"</em></li>`;
        }
        return `<li>${isQuote ? `"${escapeHtml(item)}"` : escapeHtml(item)}</li>`;
      }).join('');
      return `
        <div class="miner-section">
          <div class="miner-section-title">${title}</div>
          <ul class="miner-list">${listItems}</ul>
        </div>
      `;
    };

    showPanel(`
      <div class="miner-header">
        <span class="miner-title">Comment Miner</span>
        <button class="miner-close">×</button>
      </div>
      <div class="miner-body">
        <div class="miner-summary">${escapeHtml(data.summary)}</div>
        ${section('Pain Points', data.pain_points)}
        ${section('Verbatim Phrases', data.verbatim_phrases, true)}
        ${section('Questions Being Asked', data.questions)}
        ${section('Emotional Themes', data.emotional_themes)}
        ${section('Content Angles', data.content_angles)}
      </div>
    `);
  }

  function showError(message) {
    showPanel(`
      <div class="miner-header">
        <span class="miner-title">Comment Miner</span>
        <button class="miner-close">×</button>
      </div>
      <div class="miner-body">
        <div class="miner-error">${escapeHtml(message)}</div>
      </div>
    `);
  }

  async function runMiner() {
    const videoId = getVideoId();
    if (!videoId) {
      showError('Could not detect a YouTube video on this page.');
      return;
    }

    showLoading();

    try {
      const response = await chrome.runtime.sendMessage({
        type: 'MINE_COMMENTS',
        videoId,
        anthropicKey: ANTHROPIC_API_KEY,
        youtubeKey: YOUTUBE_API_KEY
      });

      if (response.success) {
        showResults(response.data);
      } else {
        showError(`Failed: ${response.error}`);
      }
    } catch (err) {
      showError(`Error: ${err.message}`);
    }
  }

  function injectButton() {
    if (minerBtn) return;

    minerBtn = document.createElement('button');
    minerBtn.id = 'miner-fab';
    minerBtn.textContent = 'Mine Comments';
    minerBtn.title = 'Analyze comments for audience insights';
    minerBtn.addEventListener('click', runMiner);
    document.body.appendChild(minerBtn);
  }

  // Re-inject button on YouTube navigation (SPA — page doesn't fully reload)
  let lastUrl = location.href;
  new MutationObserver(() => {
    if (location.href !== lastUrl) {
      lastUrl = location.href;
      if (minerBtn) { minerBtn.remove(); minerBtn = null; }
      removePanel();
    }
    if (location.href.includes('watch') && !minerBtn) {
      injectButton();
    }
  }).observe(document.body, { childList: true, subtree: true });

  // Initial inject
  if (location.href.includes('watch')) {
    injectButton();
  }

})();
