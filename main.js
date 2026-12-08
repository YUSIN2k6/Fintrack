/**
 * @file main.js
 * @description Electron Main Process entry point.
 * Orchestrates the Microservice API Gateway lifecycle and launches the Desktop UI window.
 */

const path = require('path');
const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const fs = require('fs');
const ApiGateway = require('./gateway/ApiGateway');

class DesktopApp {
    /**
     * Initialize the DesktopApp controller.
     */
    constructor() {
        this.mainWindow = null;
        this.gateway = new ApiGateway({
            gatewayPort: 4100,
            baseServicePort: 4101,
            dataDir: app.isPackaged
                ? path.join(app.getPath('userData'), 'data')
                : path.join(__dirname, 'data')
        });
    }

    /**
     * Create and configure the main Electron BrowserWindow.
     */
    createWindow() {
        this.mainWindow = new BrowserWindow({
            width: 1360,
            height: 860,
            minWidth: 1080,
            minHeight: 700,
            fullscreen: true,
            backgroundColor: '#FFFFFF',
            icon: path.join(__dirname, 'renderer', 'assets', 'icon_Fintrack.jpg'),
            title: 'Life Finance — Quản Lý Tài Chính Cá Nhân',
            webPreferences: {
                preload: path.join(__dirname, 'preload.js'),
                contextIsolation: true,
                nodeIntegration: false
            }
        });

        this.mainWindow.setMenuBarVisibility(false);

        // Allow toggling full-screen mode with F11
        this.mainWindow.webContents.on('before-input-event', (event, input) => {
            if (input.type === 'keyDown' && input.key === 'F11') {
                this.mainWindow.setFullScreen(!this.mainWindow.isFullScreen());
                event.preventDefault();
            }
        });

        this.mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
    }

    /**
     * Register IPC handlers for native desktop features (e.g., CSV export dialog).
     * @private
     */
    _registerIpcHandlers() {
        ipcMain.handle('export-csv', async (_event, { filename, content }) => {
            const { canceled, filePath } = await dialog.showSaveDialog(this.mainWindow, {
                title: 'Xuất báo cáo giao dịch (CSV)',
                defaultPath: filename || 'giao-dich-tai-chinh.csv',
                filters: [{ name: 'CSV Files', extensions: ['csv'] }]
            });

            if (canceled || !filePath) {
                return { saved: false };
            }

            // Prepend UTF-8 BOM so Microsoft Excel displays Vietnamese characters cleanly
            fs.writeFileSync(filePath, '\uFEFF' + content, 'utf8');
            return { saved: true, filePath };
        });

        // Gracefully shut down microservices and exit the desktop application
        ipcMain.handle('quit-app', async () => {
            await this.gateway.stop();
            app.quit();
        });
    }

    /**
     * Boot microservices, register IPC, and open the desktop window.
     */
    async start() {
        await app.whenReady();
        await this.gateway.start();
        this._registerIpcHandlers();
        this.createWindow();

        app.on('activate', () => {
            if (BrowserWindow.getAllWindows().length === 0) {
                this.createWindow();
            }
        });

        app.on('window-all-closed', async () => {
            await this.gateway.stop();
            if (process.platform !== 'darwin') {
                app.quit();
            }
        });
    }
}

const desktopApp = new DesktopApp();
desktopApp.start().catch((err) => {
    console.error('Failed to start Life Finance Desktop App:', err);
    app.quit();
});
