const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const pngToIcoModule = require('png-to-ico');
const pngToIco = pngToIcoModule.default || pngToIcoModule;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 512,
    height: 512,
    useContentSize: true,
    show: false,
    frame: false,
    transparent: true,
    webPreferences: { offscreen: true }
  });

  const svgCode = fs.readFileSync(path.join(__dirname, 'assets', 'icon.svg'), 'utf-8');
  const html = `<!DOCTYPE html><html><body style="margin:0;padding:0;overflow:hidden;background:transparent;">${svgCode}</body></html>`;

  await win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  await new Promise((r) => setTimeout(r, 300));

  const image = await win.webContents.capturePage();
  const pngBuffer = image.toPNG();
  const pngPath = path.join(__dirname, 'assets', 'icon.png');
  fs.writeFileSync(pngPath, pngBuffer);

  const icoBuffer = await pngToIco(pngPath);
  const icoPath = path.join(__dirname, 'assets', 'icon.ico');
  fs.writeFileSync(icoPath, icoBuffer);

  console.log('Готово! Теперь точно картинка в assets/icon.png и assets/icon.ico');
  app.quit();
});
