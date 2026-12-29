# Image Timeline for X

[日本語](README.md) | [简体中文](README.zh-CN.md)

Image Timeline for X is an unofficial Chrome extension for desktop `x.com` that shows only the images from the posts on your X Home. From the image list, you can view author details and post text, open post details, navigate with keyboard shortcuts, and like, repost, or bookmark posts. It runs only on `https://x.com/` and does not connect to any server of its own, collect usage data, or display ads.

![Image list](docs/preview.en.webp)

Sample screen. Images courtesy of NASA, NASA/JPL, NASA/JPL-Caltech, and NASA/JPL/USGS. NASA is not affiliated with this extension.

## Features

- Click "Images only" on X Home (For you, Following, or Lists) to open an image-only list. Click "Close" or press `Esc` to return.
- Click an image to move to the post detail page on X; returning brings you back to the same position in the image list.
- Hover over an image to display the author's icon, name, and post text, and click the author's icon to open their profile.
- Click the counts on an image to like, repost, or bookmark a post, and click again to undo. The extension clicks X's buttons on your behalf and does not call X's internal APIs directly.
- Images from the same post are placed close together and numbered, such as `2/4`.
- While the list is open, images and videos on the underlying X page are not loaded.
- The interface is available in English, Japanese, and Simplified Chinese.

## Installation

Requirements: Chrome 123 or later and desktop `x.com`. This extension is not published on the Chrome Web Store.

1. Download `image-timeline-for-x-1.0.0.zip` from [Releases](https://github.com/maccha3699/image-timeline-for-x/releases) and extract it to a permanent folder that you will not delete.
2. Open `chrome://extensions` and enable Developer mode.
3. Click "Load unpacked" and select the extracted folder.
4. Reload any X pages that are already open.

Updates are not installed automatically. To update, download the new ZIP file from Releases and replace the existing files.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `J` | Next image |
| `K` | Previous image |
| `L` | Like or undo like |
| `B` | Bookmark or undo bookmark |
| `Enter` | Open post details |
| `Esc` | Close the image list |
| `D` | Save (usable only when a compatible save extension is installed; that extension has not been released yet) |

## Settings

Click the extension icon in the browser toolbar to change the following options:

- Layout: Rows, Columns, or Squares.
- Multi-image posts: Each image or By post.
- Author and text: On hover, Always, or Never.
- Size of the images.
- Whether to include videos, reposts, and images in quoted posts.
- Whether to show like, repost, and bookmark counts and image numbers.
- Whether to preload a post on hover.

## Permissions and Network Activity

| Item | Scope | Details |
| --- | --- | --- |
| Browser permission | `storage` only | Saves display settings in this browser |
| Host access | `https://x.com/` only | Runs only on X |
| External servers, analytics, ads | None | Does not communicate with its own server, collect usage data, or include ads or analytics |

Within the X page, `extension/hook.js` wraps the page's `fetch` and `XMLHttpRequest` to read a copy of the timeline data received by X without modifying arguments or responses. The data is neither stored nor sent anywhere. Only if a compatible saver extension is installed, information about a post you choose with `D` or the save button is passed to that extension. Cookies, passwords, and direct messages are not read.

All network requests go only to X (`x.com` and `twimg.com`) and occur in the following situations:

| Situation | Destination | Notes |
| --- | --- | --- |
| Loading images shown in the list | `x.com`, `twimg.com` | Loads images for the image list; underlying X page image and video loading is stopped while the list is open |
| Scrolling the underlying X page to load more posts | `x.com`, `twimg.com` | Loaded by X; further loading stops when X's remaining request count reaches 5 or fewer |
| Hovering over an image for 0.2 seconds | `x.com`, `twimg.com` | Causes X to preload the post; can be turned off in settings |
| Clicking like, repost, or bookmark | `x.com`, `twimg.com` | Performed through X's buttons on the page |

## Verifying Safety

1. The code is neither minified nor obfuscated, and uses no external libraries. The contents of the distributed ZIP match `extension/`.
2. For the background script (`sw.js`) and the settings screen, Chrome blocks network connections via `connect-src 'none'` in the Content Security Policy of `manifest.json`. This restriction does not apply to scripts running on `x.com` pages.
3. `node scripts/check.mjs` checks whether permissions, host patterns, patterns used for network communication or dynamic code execution, references to data such as cookies, and the file list remain within the expected scope. Because this check searches for predefined string patterns, it is not proof that no risks exist.
4. `node scripts/build.mjs` builds an identical ZIP from the same source using only Node.js 22.15 or later. You can compare the SHA-256 hash of a locally built ZIP against `SHA256SUMS` in Releases.
5. Release ZIPs include an attestation proving which commit GitHub Actions built them from, which can be verified with `gh attestation verify image-timeline-for-x-1.0.0.zip -R maccha3699/image-timeline-for-x`.
6. Every change runs the check above, tests, and CodeQL on GitHub Actions.

## Limitations and Notes

- The extension may stop working if X changes its data format or page structure.
- Smartphones are not supported.
- Use this extension in accordance with X's Terms of Service.
- This extension is unofficial and has no affiliation with X Corp. "X" is a trademark of X Corp.
- The code in this repository was written using AI (Claude). The draft of this README was created with Gemini.

## License

[MIT](LICENSE)
