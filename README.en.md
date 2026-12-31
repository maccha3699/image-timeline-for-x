# Image Timeline for X

[日本語](README.md) | [简体中文](README.zh-CN.md)

An unofficial Chrome extension that pulls images and videos from your desktop X (`x.com`) home timeline into a full-screen grid. Clicking an image opens the post's detail page, and the browser's Back button returns you to the same scroll position in the gallery.

![Sample screenshot of Image Timeline for X](docs/preview.en.webp)

*Sample screenshot. Images are provided by NASA, NASA/JPL, NASA/JPL-Caltech, and NASA/JPL/USGS. NASA is not affiliated with this extension.*

## Installation and updates

Requires Chrome 123 or later. This extension is not distributed on the Chrome Web Store, so it is installed manually from a ZIP archive (automatic updates are not supported).

1. Download `image-timeline-for-x-1.2.2.zip` from [Releases](https://github.com/maccha3699/image-timeline-for-x/releases) and extract it to a folder of your choice. Keep the folder in place, as Chrome continues to load the extension from it.
2. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
3. Click **Load unpacked** and select the extracted folder.
4. Reload any open X tabs.

To update, replace the contents of that folder with the files from a newer ZIP archive and reload the extension at `chrome://extensions`.

## Usage

Open the gallery from the **Gallery view** button on the X home page (placed under the "Post" button in the left menu, or below the search box in the right sidebar when space is tight). Click **Close** at the top left or press `Esc` to exit.

- **Tabs and auto-loading**: Switch between "For you", "Following", and pinned lists from the tabs at the top. More posts load automatically as you near the bottom, and ads are skipped.
- **Post details and profiles**: Click an image to open the post detail page (`Ctrl` / `Cmd`-click or middle-click opens a new tab). Hover over an image and click the author's name or avatar to open their profile.
- **Like, repost, and bookmark**: Use the buttons at the bottom left of each image to toggle actions.
- **Multi-image posts and videos**: Multi-image posts show a badge such as `2/4` at the top left, and hovering highlights all images from the same post. Enable **Videos** in settings to include videos and GIFs; visible videos autoplay muted in a 30-second loop and stop once scrolled out of view.
- **Save to Eagle (optional)**: If [Save from X and pixiv to Eagle](https://github.com/maccha3699/x-pixiv-to-eagle) is installed, you can save images with the button at the top right of an image or by pressing `D`.

### Keyboard shortcuts

| Key | Action |
| --- | --- |
| `J` / `K` | Select next / previous image |
| `Enter` | Open the selected post's detail page |
| `L` | Like / undo like |
| `B` | Bookmark / remove bookmark |
| `D` | Save image (requires the companion Eagle extension) |
| `Esc` | Close the gallery |

## Settings

Click the extension icon in the Chrome toolbar to open settings. Changes take effect immediately on open pages.

- **Language**: `Auto (Chrome language)` (default), `日本語`, `English`, or `简体中文`
- **Layout**: `Rows` (default, uniform row height), `Columns` (uniform column width), or `Squares` (cropped squares)
- **Multi-image posts**: `Each image` (default, show every image) or `By post` (first image with image count)
- **Author and text**: `On hover` (default), `Always`, or `Never`
- **Size**: 140 px to 640 px (default: 300 px) — target row height in `Rows`, or column width in `Columns` and `Squares`
- **Include**: `Videos` (off by default), `Autoplay videos (muted)` (on), `Reposts` (on), `Images in quoted posts` (off — shows quoted media when the quote post itself has none)
- **Show on images**: toggle `Like`, `Repost`, `Bookmark`, and `Image number within a post` individually (all on by default)
- **Network**: `Preload posts on hover` (on by default — preloads post data after hovering over an image for 0.2 seconds)

## Security and architecture

### Permissions and data

The extension requests only the `storage` permission (to save your settings) and runs only on `https://x.com/*`. Timeline data is kept solely in page memory and never written to storage.

Nothing is sent to any developer server, and there is no analytics or advertising. Only when [Save from X and pixiv to Eagle](https://github.com/maccha3699/x-pixiv-to-eagle) is installed does the extension pass the post data you explicitly choose to save to that extension. Cookies, passwords, and direct messages are never read. When you switch accounts or log out on X, a signal with no account details is sent over `BroadcastChannel` so other open `x.com` tabs discard cached posts.

### Network behavior

Connections go only to X's servers (`x.com` and `twimg.com`). Rather than calling X's API directly, `extension/hook.js` wraps the page's `fetch` and `XMLHttpRequest` to read clones of timeline responses without altering requests or responses.

Likes, reposts, and bookmarks are triggered by clicking the corresponding buttons on the underlying X page, and loading more posts scrolls that underlying page. While the gallery is open, `display: none` is applied to images and videos on the background page to avoid duplicate downloads, and auto-loading stops when `x-rate-limit-remaining` drops to 5 or below. Video autoplay and hover preloading can both be disabled in settings.

### Verification and reproducible builds

The source code is neither minified nor obfuscated and uses no third-party libraries. Network access from the service worker and settings page is blocked by `manifest.json`'s CSP (`connect-src 'none'`). With Node.js 22.15 or later, you can run checks and reproduce the release build locally:

```sh
node scripts/check.mjs       # Static checks on permissions, host scope, banned APIs, and file list
node --test test/*.test.mjs  # Unit tests
node scripts/build.mjs       # Builds ZIP and SHA256SUMS in dist/ (matches Releases when built from the same tag)
```

Release ZIP archives include GitHub Artifact Attestations, verifiable with `gh attestation verify image-timeline-for-x-1.2.2.zip -R maccha3699/image-timeline-for-x`. To report a vulnerability, see [SECURITY.md](SECURITY.md).

## Notes

- Unofficial extension, not affiliated with X Corp. "X" is a trademark of X Corp. Changes on X may break functionality.
- Claude was used to write the code, and Gemini to write this README.
- Licensed under the [MIT License](LICENSE).
