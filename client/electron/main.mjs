import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const isDev = process.env.NODE_ENV === 'development';
let mainWindow;
let loadingWindow;
let pythonProcess;
let weSpawnedBackend = false; // Track if WE started the backend

function startPythonBackend() {
  const swinirServiceDir = path.join(__dirname, '../../swinir-service');

  let pythonExecutable = path.join(swinirServiceDir, 'venv', 'Scripts', 'python.exe');
  if (process.platform !== 'win32') {
    pythonExecutable = path.join(swinirServiceDir, 'venv', 'bin', 'python');
  }
  if (!fs.existsSync(pythonExecutable)) {
    pythonExecutable = 'python'; // Fallback
  }

  // Use uvicorn module from the venv
  pythonProcess = spawn(pythonExecutable, ['-m', 'uvicorn', 'app.main:app', '--host', '0.0.0.0', '--port', '8001'], {
    cwd: swinirServiceDir,
    detached: false,
    env: {
      ...process.env,
      PYTORCH_CUDA_ALLOC_CONF: 'expandable_segments:True'
    }
  });
  weSpawnedBackend = true;

  pythonProcess.stdout.on('data', (data) => {
    console.log(`[Python]: ${data}`);
    if (mainWindow) {
      mainWindow.webContents.send('backend-log', `[INFO] ${data}`);
    }
  });

  pythonProcess.stderr.on('data', (data) => {
    console.error(`[Python ER]: ${data}`);
    if (mainWindow) {
      mainWindow.webContents.send('backend-log', `[SYS] ${data}`);
    }
  });
}

function checkBackendHealth(retries = 45) {
  return new Promise((resolve, reject) => {
    const check = (attemptsLeft) => {
      http.get('http://localhost:8001/health', (res) => {
        if (res.statusCode === 200) {
          resolve();
        } else {
          retry(attemptsLeft);
        }
      }).on('error', () => {
        retry(attemptsLeft);
      });
    };

    const retry = (attemptsLeft) => {
      if (attemptsLeft <= 0) {
        reject(new Error('Backend timeout'));
      } else {
        setTimeout(() => check(attemptsLeft - 1), 1000);
      }
    };
    check(retries);
  });
}

function createLoadingWindow() {
  loadingWindow = new BrowserWindow({
    width: 450,
    height: 350,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    }
  });

  const loadingHTML = `data:text/html;charset=utf-8,
    <html>
      <body style="background: #09090b; color: white; display: flex; align-items: center; justify-content: center; font-family: system-ui, sans-serif; height: 100vh; margin: 0; border: 1px solid #27272a; border-radius: 12px;">
        <div style="text-align: center;">
          <h2 style="font-weight: 900; letter-spacing: 0.1em; color: #a1a1aa;">UPS7XLER - Upscaler</h2>
          <p style="color: #71717a; font-size: 14px;">Waking up SwinIR engine...</p>
        </div>
      </body>
    </html>
  `;
  loadingWindow.loadURL(loadingHTML);
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 900,
    height: 650,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));

  mainWindow.once('ready-to-show', () => {
    if (loadingWindow) {
      loadingWindow.close();
    }
    mainWindow.show();
  });

  // No-op: handled by will-quit and default close behavior
}

// IPC: Delete a job via backend API
ipcMain.handle('delete-job', async (_event, jobId) => {
  return new Promise((resolve, reject) => {
    const req = http.request(`http://localhost:8001/upscale/jobs/${jobId}`, {
      method: 'DELETE',
    }, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => resolve(JSON.parse(body || '{}')));
    });
    req.on('error', reject);
    req.end();
  });
});

app.whenReady().then(async () => {
  createLoadingWindow();
  try {
    // Fast check if backend is already running
    await new Promise((resolve, reject) => {
      const req = http.get('http://localhost:8001/health', (res) => {
        if (res.statusCode === 200) resolve();
        else reject();
      }).on('error', reject);
      req.setTimeout(500, reject);
    });
    console.log("Backend already running externally.");
  } catch (e) {
    console.log("Spawning SwinIR backend...");
    startPythonBackend();
    await checkBackendHealth();
  }

  try {
    createMainWindow();
  } catch (error) {
    console.error('Failed to start UI', error);
    app.quit();
  }

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  if (pythonProcess && weSpawnedBackend) {
    console.log("Shutting down SwinIR backend...");
    if (process.platform === 'win32') {
      // On Windows, the python process might have children (uvicorn workers).
      // use taskkill to recursively terminate the entire process tree.
      spawn('taskkill', ['/f', '/t', '/pid', pythonProcess.pid.toString()]);
    } else {
      pythonProcess.kill('SIGTERM');
    }
  }
});
