# Image Timeline for X

[日本語](README.md) | [简体中文](README.zh-CN.md)

A Chrome extension that displays the images and videos in your X (formerly Twitter) home timeline as a full-screen list. Clicking an image opens the post's detail page, and the browser's Back button returns to the original scroll position in the list. The supported site is x.com on desktop. This is an unofficial extension and is not affiliated with X Corp.

![Image list screen](docs/preview.en.webp)

The screen shown is a sample. Images are provided by NASA, NASA/JPL, NASA/JPL-Caltech, and NASA/JPL/USGS. NASA is not affiliated with this extension.

## Usage

### Open the list

- On the X home page, click "Gallery view" below the "Post" button in the left menu. If the left menu shows only icons, this button also shows only an icon. If the window is too short to have space in the left menu, the button appears below the search box in the right sidebar.
- Use the tabs at the top of the list to switch between "For you", "Following", and Lists.

### View images

- Subsequent posts are loaded automatically as you approach the end of the list.
- Ads are not displayed. Videos are hidden by default. Turn on "Videos" in the settings to display them.
- Videos on the screen play automatically without sound. The first 30 seconds are repeated, and videos that leave the screen stop.
- For posts with multiple images, the image number is displayed at the top left of each image in the form `2/4`. In the "Rows" layout, the gap is 2 px between images of the same post and 8 px between images of different posts.
- Hovering over an image displays the author's profile image, name, and post text. Clicking the profile image opens the author's profile page.

### Like, repost, and bookmark

- Click the like, repost, or bookmark count button at the bottom left of an image to perform that action. Click it again to undo it.

### Close the list

- Click "Close" at the top left, or press `Esc`.

## Installation

Requires Google Chrome 123 or later. The display languages are Japanese, English, and Simplified Chinese, selectable in the settings. Not distributed on the Chrome Web Store. Automatic updates are not supported.

1. Download `image-timeline-for-x-1.2.2.zip` from [Releases](https://github.com/maccha3699/image-timeline-for-x/releases).
2. Extract the ZIP file to any folder. Chrome keeps reading from this folder, so do not delete it after installation.
3. Open `chrome://extensions` in Chrome and turn on "Developer mode".
4. Click "Load unpacked" and select the folder from step 2.
5. Reload any open X pages.

To update, replace the contents of the folder with the contents of the new ZIP file, and reload the extension at `chrome://extensions`.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `J` | Select the next image |
| `K` | Select the previous image |
| `L` | Like, or undo a like |
| `B` | Bookmark, or remove a bookmark |
| `D` | Save the image (requires [Save from X and pixiv to Eagle](https://github.com/maccha3699/x-pixiv-to-eagle)) |
| `Enter` | Open the post's detail page |
| `Esc` | Close the list |

## Settings

Click the extension icon in the Chrome toolbar to display the settings.

| Setting | Default | Description |
| --- | --- | --- |
| Language | Auto | Select "Auto (Chrome language)", "日本語", "English", or "简体中文". Changes are applied to open pages immediately. |
| Layout | Rows | "Rows" gives the images in each row the same height. "Columns" gives all columns the same width. "Squares" crops images to squares. |
| Multi-image posts | Each image | "Each image" displays all images. "By post" displays the first image and the number of images. |
| Author and text | On hover | When to display the author's profile image, name, and post text: "On hover", "Always", or "Never". |
| Size | 300 px | Base row height for "Rows", and base column width for "Columns" and "Squares". Adjustable from 140 px to 640 px. |
| Videos | Off | Includes videos and GIFs in the list. |
| Autoplay videos (muted) | On | Plays videos on the screen without sound. When off, only the thumbnail and duration are displayed. |
| Reposts | On | Includes images from reposted posts. |
| Images in quoted posts | Off | For quote posts without images, includes the images of the quoted post. |
| Like, Repost, Bookmark, Image number within a post | On | Selects each item to display on the images. |
| Preload posts on hover | On | Fetches the post's data after hovering over an image for 0.2 seconds, which shortens the time to display the detail page. |

## Notes

- Changes to X may cause this extension to stop working.
- Comply with X's terms of service.
- "X" is a trademark of X Corp.
- Claude was used to write the code, and Gemini to draft the README.

## Technical details and security

### Permissions and data handling

| Item | Details |
| --- | --- |
| Permission | `storage` (stores the display settings) |
| Content script match | `https://x.com/*` |
| How data is obtained | `extension/hook.js` wraps the page's `window.fetch` and `XMLHttpRequest`, and reads clones of the timeline's GraphQL responses. Request arguments and responses are not modified. |
| Storage of obtained data | Held only in the page's memory. Not written to storage. |
| Transmission | Nothing is sent to the developer's servers, no usage data is collected, and no ads are displayed. Only if "Save from X and pixiv to Eagle" is installed, information about a post you choose to save is sent to that extension. |
| Notification between tabs | When you switch accounts or log out on X, other x.com tabs open in the same browser are notified through `BroadcastChannel` and discard the posts they hold. The notification contains no account information. |
| Data not read | Cookies, passwords, and direct messages |

### When requests are sent

Connections are made only to X's servers (x.com and twimg.com).

| Condition | Request |
| --- | --- |
| Displaying the list | Images and profile images are fetched from `pbs.twimg.com`. |
| Autoplaying videos | MP4 files of the videos on the screen are fetched from `video.twimg.com`. Among the versions with a short side of 360 px or less, the lowest one sufficient for the display size is selected. Fetching stops when a video leaves the screen. This can be disabled in the settings. |
| Scrolling the list | The X page behind the list is scrolled to its end, and X's script fetches subsequent posts. |
| Hovering over an image for 0.2 seconds or longer | `preloadRoute` of the page's router (TanStack Router) is called to fetch the post's data. This can be disabled in the settings. |
| Like, repost, or bookmark | `click()` is called on the corresponding button on the X page. X's script sends the request. |

- While the list is displayed, `display: none` is applied to images and videos on the X page behind it to prevent them from loading.
- When the `x-rate-limit-remaining` response header of the timeline is 5 or less, fetching subsequent posts stops.

### Verification

- The source code is not minified or obfuscated. No third-party libraries are used.
- The Content Security Policy (`connect-src 'none'`) in `manifest.json` prohibits network connections from the service worker and the settings page. This limit does not apply to content scripts.
- `node scripts/check.mjs` statically checks the permissions, target site, use of network APIs and dynamic code execution, references to cookies and similar data, and file list. It is a pattern check based on regular expressions and does not prove the absence of vulnerabilities.
- `node scripts/build.mjs` produces reproducible builds. The SHA-256 of a ZIP file built from the same source code matches `SHA256SUMS` in Releases. Node.js 22.15 or later is required.
- The ZIP files in Releases have build provenance from GitHub Artifact Attestations. Verify it with `gh attestation verify image-timeline-for-x-1.2.2.zip -R maccha3699/image-timeline-for-x`.
- Static checks, unit tests, and CodeQL run on GitHub Actions for every push and pull request.

## License

[MIT License](LICENSE)
