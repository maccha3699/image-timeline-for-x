# Image Timeline for X

[日本語](README.md) | [简体中文](README.zh-CN.md)

A Chrome extension for viewing your X timeline (x.com on a PC) as a list of images. On your home page, press "Images only" to open a full-screen list of images, without text-only posts. Click an image to go to its post, and go back to continue from the same place. This is an unofficial extension and is not affiliated with X Corp.

![Image list](docs/preview.en.webp)

This is a sample screen. The images are published by NASA, NASA/JPL, NASA/JPL-Caltech, and NASA/JPL/USGS. NASA is not affiliated with this extension.

## How to use

### Open

- On the X home page, the "Images only" button appears in the right column, below links such as the terms of service. In a narrow window, it appears to the right of the timeline or at the bottom right of the screen.
- Press the button to open the list. Use the tabs at the top to switch between For you, Following, and your Lists.

### View

- Scroll down to add images from more posts.
- Ads are not shown. You can show videos by changing a setting.
- Images from the same post are placed close together and numbered, such as `2/4`.
- Hover over an image to see the author's icon, name, and the post text. Click the icon to go to the author's profile.

### Like, repost, and bookmark

- Click a count on an image to like, repost, or bookmark the post. Click it again to undo.

### Open a post

- Click an image to go to the post on X. Use your browser's Back button to return to the same place in the list.

### Close

- Press "Close" at the top left, or `Esc`, to return to the normal timeline.

## Installation

Chrome 123 or later is required. The extension is shown in Japanese, English, or Simplified Chinese.

1. Download `image-timeline-for-x-1.0.1.zip` from [Releases](https://github.com/maccha3699/image-timeline-for-x/releases).
2. Extract the ZIP file to a place where you will not delete it.
3. Open `chrome://extensions` in Chrome.
4. Turn on Developer mode.
5. Press "Load unpacked".
6. Choose the extracted folder.
7. If X pages are already open, reload them.

This is not on the Chrome Web Store. It is not updated automatically. To update, replace it with the new ZIP.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `J` | Next image |
| `K` | Previous image |
| `L` | Like |
| `B` | Bookmark |
| `Enter` | Open the post |
| `Esc` | Close |
| `D` | Save. Available only if [Save from X and pixiv to Eagle](https://github.com/maccha3699/x-pixiv-to-eagle) is installed |

## Settings

Press the toolbar icon to change these settings.

| Setting | Default | What it changes |
| --- | --- | --- |
| Layout | Rows | Arranges images as "Rows", "Columns", or "Squares". |
| Multi-image posts | Each image | "Each image" shows every image. "By post" shows only the first one, with the number of images at the top left. |
| Author and text | On hover | Chooses when to show the author's icon, name, and post text: "On hover", "Always", or "Never". |
| Size | Medium | Changes the size of the images in the list. |
| Videos | Off | Also shows videos in the list. |
| Reposts | On | Also shows images from reposted posts. |
| Images in quoted posts | Off | When a post without images quotes another post, shows the images of the quoted post. |
| Counts and numbers | On | Shows the counts of likes, reposts, and bookmarks, and the image number within a post, on the images. Each can be turned on or off. |
| Preload posts on hover | On | When you hover over an image for 0.2 seconds, loads the post before you click, so that it opens faster. |

## Notes

- If X changes its data or pages, this may stop working.
- It does not work on smartphones.
- Follow X's terms of service.
- "X" is a trademark of X Corp.
- The code was written with AI (Claude). The README was drafted with Gemini.

## How it works and safety

### Permissions and data

| Item | Details |
| --- | --- |
| Permission | Only `storage`, used to save the display settings in this browser. |
| Where it runs | Only `https://x.com/`. |
| Connections to our own server | None. There is no usage tracking, advertising, or analytics. |
| Data it reads | A copy of the timeline data the X page received, read within the page. To do this, `extension/hook.js` wraps the page's `fetch` and `XMLHttpRequest`. Arguments and responses are not changed. |
| What happens to the data | It is not stored or sent anywhere. Only if [Save from X and pixiv to Eagle](https://github.com/maccha3699/x-pixiv-to-eagle) is installed, information about a post you choose with `D` or the save button is passed to that extension. |
| Data it does not read | Cookies, passwords, and direct messages |

### When connections happen

Connections go only to X (x.com and twimg.com), in these cases.

| When | What happens |
| --- | --- |
| The list is shown | Loads the images and author icons in the list. |
| You scroll down the list | Scrolls the X page underneath as well, so that X loads more posts. |
| You hover over an image for 0.2 seconds | Has X load the post in advance. You can turn this off in the settings. |
| You press like, repost, or bookmark | Presses the button on the X page for you, and X sends the request. X's internal APIs are not called directly. |

While the list is open, images and videos on the X page underneath are not loaded. When X's remaining request count drops to 5 or fewer, loading more posts also stops.

### How to check

1. The code is not minified or obfuscated. It uses no external libraries. The contents of the ZIP are the same as `extension/`.
2. Chrome blocks connections from `sw.js` and the settings page through `connect-src 'none'` in the Content Security Policy of `manifest.json`. This limit does not cover scripts running on x.com pages.
3. `node scripts/check.mjs` checks that the permissions, where it runs, patterns used for connections or for running code dynamically, references to cookies and similar data, and the list of files stay within the defined range. It searches for specific patterns as text, so it does not prove that there is no risk at all.
4. `node scripts/build.mjs` makes the same ZIP from the same source. You can compare the SHA-256 of your ZIP with `SHA256SUMS` in Releases. It needs only Node.js 22.15 or later.
5. The ZIP in Releases carries proof of which commit GitHub Actions built it from. Check it with this command.

   ```sh
   gh attestation verify image-timeline-for-x-1.0.1.zip -R maccha3699/image-timeline-for-x
   ```

6. Every change runs the check above, the tests, and CodeQL on GitHub Actions.

## License

[MIT](LICENSE)
