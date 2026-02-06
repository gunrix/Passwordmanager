# 🔐 Password Manager

A secure, local-only password manager built with Electron and React. All your data stays on your device, encrypted with AES-256-GCM.

![Password Manager](public/favicon.png)

## ✨ Features

- **🔒 Military-grade encryption** — AES-256-GCM with PBKDF2-SHA512 key derivation (600,000 iterations)
- **🏠 100% Offline** — No cloud, no servers, your data never leaves your device
- **🔑 2FA Support** — Optional TOTP-based two-factor authentication
- **📱 TOTP Generator** — Built-in authenticator for your other accounts
- **🛡️ Travel Mode** — Hide sensitive items when crossing borders
- **📊 Security Dashboard** — Analyze password strength and find vulnerabilities
- **🗂️ Organization** — Folders, tags, and favorites for easy management
- **📎 File Attachments** — Securely store documents and files
- **🔄 Version History** — Track changes and restore previous versions
- **🗑️ Recycle Bin** — Recover accidentally deleted items
- **📥 Import/Export** — Support for CSV and JSON formats
- **🎨 Modern UI** — Beautiful dark theme with smooth animations

## 🚀 Quick Start

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- npm (comes with Node.js)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/password-manager.git
cd password-manager

# Install dependencies
npm install

# Start development mode
npm run dev
```

### Building for Production

```bash
# Create distributable package
npm run package
```

The installer will be created in the `dist-electron/` folder.

## 🔧 Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build the React frontend |
| `npm run package` | Create production installer |
| `npm run clean` | Remove build artifacts and databases |

## 🏗️ Tech Stack

- **Frontend:** React 18, Tailwind CSS, Framer Motion
- **Backend:** Electron 28, better-sqlite3
- **Security:** Node.js crypto (PBKDF2, AES-256-GCM)
- **2FA:** otplib, qrcode

## 🔐 Security

Password Manager takes security seriously:

- **Master Password** — Never stored, used only to derive encryption key
- **PBKDF2-SHA512** — 600,000 iterations for key derivation
- **AES-256-GCM** — Authenticated encryption for all sensitive data
- **Hardware Binding** — Optional machine-specific encryption layer
- **Auto-lock** — Configurable inactivity timeout
- **Self-destruct** — Wipe data after 10 failed login attempts

## 📁 Project Structure

```
├── electron/           # Electron main process
│   ├── main.js         # Main entry point
│   ├── crypto.js       # Encryption utilities
│   ├── db.js          # SQLite database
│   └── handlers/       # IPC handlers
├── src/               # React frontend
│   ├── components/    # UI components
│   ├── context/       # React context (state)
│   ├── hooks/         # Custom hooks
│   └── utils/         # Utility functions
└── public/            # Static assets
```

## 📝 License

MIT License — feel free to use, modify, and distribute.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

**⚠️ Disclaimer:** This software is provided as-is. Always keep backups of your important data.
