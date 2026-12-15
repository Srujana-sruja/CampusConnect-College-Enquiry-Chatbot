# CampusConnect – College Enquiry Chatbot PWA

A simple, clean Progressive Web App (PWA) starter project for a college enquiry chatbot. It uses HTML, CSS and vanilla JavaScript, so it is easy to understand and customize in VS Code.

## Features

- Student and administrator sign in / sign up
- Fixed administrator login: username `Srujana`, password `Srujana@2026`
- Show / hide password button on every password input
- Administrator can create, update and delete student accounts
- Email validation with an inline error and a toast message
- Update notification for each process, addressed to the registered email
- Offline update queue: updates wait and send when the network returns
- Download ask on first run, and direct open when the app is already installed
- Chat-style college enquiry interface
- Rule-based chatbot answers for courses, admissions, fees, facilities, documents, placements and contact details
- Quick question buttons
- Online/offline status indicator and offline bar
- Service worker caching so the app shell can open offline after the first successful load
- Web app manifest and 192px / 512px app icons
- Browser notification permission

## Requirements

- Visual Studio Code
- Google Chrome or Microsoft Edge
- VS Code extension: **Live Server**

## Run the project

1. Extract `college-enquiry-chatbot-pwa.zip`.
2. Open the extracted `college-enquiry-chatbot-pwa` folder in VS Code.
3. Install the **Live Server** extension if it is not already installed.
4. Right-click `index.html` and choose **Open with Live Server**.
5. The app opens at a local address similar to `http://127.0.0.1:5500`.

**Important:** Do not open `index.html` directly using a `file://` path. Service workers and PWA installation require a secure context. `localhost` / `127.0.0.1` through Live Server is suitable for local development.

## Run on a phone or tablet

The app needs `https://` to install and to work offline on a phone. A plain `http://` address on your Wi-Fi is not secure, so the phone will open the app but will not install it and will not cache it.

### Option A – Put the app online (easiest, needs `https://`)

1. Upload the whole folder to a free static host, for example GitHub Pages, Netlify Drop or Vercel.
2. Open the `https://` link on the phone in Chrome.
3. Use the browser menu and choose **Install app** (or **Add to Home screen**).

The app then works offline after the first load.

### Option B – Test on the phone from this computer (same Wi-Fi)

1. Start a local server in the project folder:
   ```bash
   python -m http.server 4173 --bind 0.0.0.0
   ```
2. Find the computer IPv4 address (`ipconfig`). Example: `192.168.1.13`.
3. Open `http://192.168.1.13:4173` in the phone browser.
4. Allow the port in the Windows Firewall if the phone cannot connect.

The chat, sign in and student accounts work. Install and the service worker stay off, because the address is not secure.

### Option C – Secure local test with Chrome USB port forwarding

This gives the phone a real `https`-like localhost address, so install and offline work.

1. Connect the phone with USB and turn on USB debugging.
2. On the computer, open `chrome://inspect/#devices` and choose **Port forwarding**.
3. Add `4173` → `127.0.0.1:4173` and tick **Enable port forwarding**.
4. On the phone, open `http://localhost:4173` in Chrome.

## Test each feature

### Sign in and sign up
Open the app and choose **Sign in** or **Sign up**. Students create an account with a name, email and password. Signup checks the email format and shows an error for a bad address.

Administrator sign in: username `Srujana`, password `Srujana@2026`. Administrator signup uses the same fixed password and stores the email for updates.

### Student accounts (administrator)
Sign in with the administrator username and password. The **Student accounts** section appears below the chat only for an administrator.

1. **Add**: enter a full name, a valid email and a password (at least 8 characters, with a letter and a number), then choose **Add student**.
2. **Update**: choose **Edit** on a student, change the name, email or password, then choose **Save changes**. Leave the password empty to keep the old one.
3. **Delete**: choose **Delete** and confirm the browser question.

Each add, update and delete adds an update notification for the registered email. A deleted account cannot sign in again.

### Chatbot
Type a question or click one of the popular question chips. The responses are sample, rule-based answers stored in `app.js`.

### Offline mode
1. Open the app once using Live Server and wait for it to finish loading.
2. In Chrome/Edge DevTools, open **Network** and select **Offline**, or disconnect your internet.
3. Refresh the page. The cached app shell and chatbot should still load.
4. The status at the top changes to Offline.

The Google Fonts import is optional and may not load offline; the app uses a local system fallback font.

### Notifications
Open the bell in the top bar, then choose **Enable browser notifications**. The app asks for permission.

Each process (sign up, sign in, enquiry, install) adds an update for the signed-in email. Open the bell to see the update list. When the app is offline, updates stay in the list with the status **Waiting for network**. When the network returns, the app marks them delivered and shows a browser notification.

Real email delivery and push while the app is closed need a backend service.

### Install as an app
Use the **Install app** button if the browser displays it. In Chrome/Edge, you can also use the install icon in the address bar or the browser menu. Install availability depends on browser, platform and PWA criteria.

## Customize for your college

Open `app.js` and edit the `answers` array to change the chatbot responses. Keep answers factual and use the college's approved information.

Open `index.html` and replace:
- `CampusConnect` with your college/project name
- `admissions@example.edu` with the official college email

You can add the official phone number, address, course list and fee details to the relevant answers. The current content is demo information, not official college data.

## Project structure

```text
college-enquiry-chatbot-pwa/
├── index.html
├── style.css
├── app.js
├── manifest.json
├── service-worker.js
├── icons/
│   ├── icon-192.png
│   └── icon-512.png
└── README.md
```

## Technology used

- HTML5 – page structure
- CSS3 – responsive user interface
- JavaScript – chatbot, notifications, install prompt and network status
- Web App Manifest – app name, icons, theme and standalone display
- Service Worker + Cache API – offline support

## Limitations / next improvements

- This is a front-end demo chatbot. It does not connect to a real college database or AI API.
- The chatbot uses keyword matching; it is not a generative AI model.
- Updates are stored on the device and shown as browser notifications. The app does not send real email. To send email to the registered address, connect a backend email service.
- Push while the app is closed needs a push service and a server. The service worker has a `push` handler ready for it.
- Offline updates send when the app is open and the network returns.
- For production, replace sample answers with verified college information and add a backend so student accounts are shared between devices. The current administrator panel changes accounts only on this device.
