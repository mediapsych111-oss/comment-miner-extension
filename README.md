# Comment Miner — v0.1

Chrome extension that analyzes YouTube comments for audience pain points, verbatim language, questions, and content angles.

## Setup

### 1. Add your API keys

Open `config.js` and add both keys:

```js
const ANTHROPIC_API_KEY = 'sk-ant-...';
const YOUTUBE_API_KEY = 'AIza...';
```

- Anthropic key: https://console.anthropic.com/
- YouTube Data API key: https://console.cloud.google.com/ → APIs & Services → YouTube Data API v3

### 2. Load in Chrome

1. Go to `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `comment-miner-extension` folder

### 3. Use it

1. Go to any YouTube video
2. Click **Mine Comments** in the bottom-right corner
3. Wait ~5 seconds while it fetches and analyzes 100 comments
4. Review the panel:
   - **Pain Points** — what the audience is struggling with
   - **Verbatim Phrases** — exact language worth using in your content
   - **Questions Being Asked** — explicit and implied questions
   - **Emotional Themes** — underlying emotional states
   - **Content Angles** — specific video ideas based on the comments

## Notes

- Works on any public YouTube video with comments enabled
- Pulls the top 100 comments by relevance (most-liked first)
- YouTube Data API quota: 10,000 units/day — more than enough for personal use
- Best used on competitor videos in the mental clarity / psychology niche
