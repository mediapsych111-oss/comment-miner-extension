chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'MINE_COMMENTS') {
    mineComments(request.videoId, request.anthropicKey, request.youtubeKey)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

async function mineComments(videoId, anthropicKey, youtubeKey) {
  // Step 1: Fetch top 100 comments from YouTube
  const ytUrl = `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&videoId=${videoId}&maxResults=100&order=relevance&key=${youtubeKey}`;

  const ytResponse = await fetch(ytUrl);
  if (!ytResponse.ok) {
    const err = await ytResponse.text();
    throw new Error(`YouTube API error ${ytResponse.status}: ${err}`);
  }

  const ytData = await ytResponse.json();

  if (!ytData.items || ytData.items.length === 0) {
    throw new Error('No comments found on this video.');
  }

  const comments = ytData.items.map(item =>
    item.snippet.topLevelComment.snippet.textDisplay
  );

  // Step 2: Send to Claude for analysis
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': anthropicKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true'
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2048,
      messages: [{ role: 'user', content: buildPrompt(comments) }]
    })
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Claude API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const content = data.content[0].text;

  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('Could not parse Claude response');

  return JSON.parse(jsonMatch[0]);
}

function buildPrompt(comments) {
  const commentBlock = comments.map((c, i) => `${i + 1}. ${c}`).join('\n');

  return `You are analyzing YouTube comments to surface audience intelligence for a content creator. Return JSON only — no markdown, no other text.

Comments:
"""
${commentBlock}
"""

Analyze these comments and return this exact JSON structure:
{
  "pain_points": [
    {"theme": "short theme name", "example": "verbatim quote from a comment"}
  ],
  "verbatim_phrases": [
    "exact phrase worth using in content"
  ],
  "questions": [
    "question the audience is asking"
  ],
  "emotional_themes": [
    "emotional pattern present in comments"
  ],
  "content_angles": [
    "specific video topic or angle this audience would respond to"
  ],
  "summary": "2-3 sentence overview of what this audience is struggling with and what they want"
}

Rules:
- pain_points: up to 5, ranked by frequency. Use verbatim quotes where possible.
- verbatim_phrases: up to 10. Exact words from comments that reveal how this audience talks.
- questions: up to 8. Real questions being asked, explicit or implied.
- emotional_themes: up to 5. The underlying emotional states present.
- content_angles: up to 5. Specific actionable video ideas based on what you see.
- Keep everything grounded in what's actually in the comments — no assumptions.`;
}
