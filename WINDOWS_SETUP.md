# OpenClaw Studio: Windows Setup Guide 🪟

Use this guide to run OpenClaw Studio in development mode or build it manually on your Windows machine.

## 1. Prerequisites (Approx. 5GB)

You must install these three core components to compile the high-performance Rust backend on Windows:

### A. Visual Studio Build Tools
1.  Download from [visualstudio.microsoft.com/downloads/](https://visualstudio.microsoft.com/downloads/) (Look for "Build Tools for Visual Studio 2022").
2.  Run the installer and select the **"Desktop development with C++"** workload.
3.  Ensure "MSVC v143" and "Windows 11 SDK" (or Windows 10) are checked.

### B. Rust
1.  Download `rustup-init.exe` from [rust-lang.org](https://www.rust-lang.org/tools/install).
2.  Choose the default installation (option 1).

### C. Node.js
-   Install Node.js 18+ from [nodejs.org](https://nodejs.org/).

---

## 2. Launching in Development Mode

Once the tools are installed, follow these commands in your terminal (PowerShell or CMD):

```powershell
# 1. Install dependencies
npm install

# 2. Start the development environment
npm run dev:tauri
```

This will launch the **OpenClaw Studio** window with live-reloading enabled.

---

## 3. Manual Build (Generating .exe)

To generate a standalone installer without using GitHub Actions:

```powershell
npm run build:tauri
```

Your installer will be located at:
`src-tauri\target\release\bundle\msi\openclaw-studio_0.1.0_x64_en-US.msi`

---

## Troubleshooting

-   **"WebView2 not found"**: Most modern Windows PCs have this, but if you get an error, install it from [Microsoft's Evergreen Bootstrapper](https://developer.microsoft.com/en-us/microsoft-edge/webview2/).
-   **"Command not found: tauri"**: Ensure you have run `npm install` to install the Tauri CLI locally in the project.
