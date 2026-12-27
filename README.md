<p align="center">
  <img src="https://img.shields.io/github/v/release/grollcake/sshfs-win-manager?sort=semver" alt="Latest release">
  <img src="https://img.shields.io/github/downloads/grollcake/sshfs-win-manager/total" alt="Downloads">
</p>

# SSHFS-Win Manager

## Introduction 
SSHFS-Win Manager is a GUI (graphical user interface) for SSHFS on Windows.

This is a fork of [evsar3/sshfs-win-manager](https://github.com/evsar3/sshfs-win-manager) by Evandro Araujo. It fixes connections on Windows 11 versions that no longer include WMIC, and has a redesigned interface for managing connections. See the [releases](https://github.com/grollcake/sshfs-win-manager/releases) for all changes.

## Installation
**Step 1**  

Install SSHFS-Win on your Windows computer.  
Follow their [installation instructions](https://github.com/winfsp/sshfs-win/blob/master/README.md) before continuing.  

**Step 2**  

Once SSHFS-Win is installed, [**download the latest sshfs-win-manager**](https://github.com/grollcake/sshfs-win-manager/releases/latest) and install it.  
The installer is not code signed, so Windows may show a SmartScreen warning.  

**Step 3**  

Add your connections and enjoy!

## Features

- Electron-based application. [Electron](https://github.com/electron/electron) is the same engine that powers [Visual Studio Code](https://github.com/microsoft/vscode), [Discord](https://discordapp.com/), [GitKraken](https://www.gitkraken.com/) and many more.

- User-friendly and intuitive interface

- Multiple authentication methods: 
  - Password<sup>1</sup>
  - Private Key (without password)
  - Ask for password

- Startup with Windows
- Close to system tray
- Quick debug tool
- Supports advanced command line params
- Duplicate connections, and undo deleting them
- Reorder connections by dragging
- Connection debug log

## Screenshots
<img src="docs/screenshots/main-window.png" alt="Main window with three connections" width="675">

*Main window*

<img src="docs/screenshots/edit-connection.png" alt="Connection tab of the edit window" width="405"> <img src="docs/screenshots/edit-connection-advanced.png" alt="Advanced tab of the edit window" width="405">

*Add & edit connections*

![System tray](https://user-images.githubusercontent.com/1992754/179056152-9a7088c4-f23a-4c0d-b70b-1ccf879897fb.png)  
*Close to system tray*

## Building
Tested with Node.js 22 on Windows. In PowerShell:

```powershell
npm install --ignore-scripts --legacy-peer-deps
node node_modules/electron/install.js

# webpack 4 needs this on Node.js 17 and later
$env:NODE_OPTIONS = '--openssl-legacy-provider'
npm run build
```

The installer is written to `build/release`. Use `npm run build:dir` to only create the unpacked app in `build/release/win-unpacked`.

## Donation
Donations go to the author of the original project, who passes them on to charity: [make a donation](https://www.paypal.com/cgi-bin/webscr?cmd=_s-xclick&hosted_button_id=HXZUJ8WX47238).

## Notes
<sup>1</sup> This software stores your password in a plain json file. If there is any concerns on storing your password that way, please use one of the other authentication methods. See [issue #28](https://github.com/evsar3/sshfs-win-manager/issues/28) of the original project

## License
MIT License

Copyright (c) 2020 Evandro Araújo

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
