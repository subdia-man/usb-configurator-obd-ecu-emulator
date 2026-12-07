const portSelect = document.getElementById('portSelect');
const baudSelect = document.getElementById('baudSelect');
const refreshBtn = document.getElementById('refreshBtn');
const sendBtn = document.getElementById('sendBtn');
const progressBar = document.getElementById('progressBar');
const statusDiv = document.getElementById('status');

// Загрузка списка портов
async function loadPorts() {
  const ports = await window.api.getPorts();
  portSelect.innerHTML = '';
  ports.forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.path;
    opt.textContent = p.friendlyName;
    portSelect.appendChild(opt);
  });
}

// Слушаем прогресс передачи из main.js
window.api.onProgress((percent) => {
  progressBar.value = percent;
  statusDiv.textContent = `Передача данных: ${percent}%`;
});

// Нажатие на кнопку отправки
sendBtn.addEventListener('click', async () => {
  if (!portSelect.value) {
    statusDiv.textContent = 'Ошибка: выберите COM-порт!';
    return;
  }

  sendBtn.disabled = true;
  progressBar.value = 0;
  statusDiv.textContent = 'Подготовка...';

  const settings = {
    param1: document.getElementById('param1').value,
    param2: document.getElementById('param2').value,
    mode: document.getElementById('modeCheck').checked
  };

  const result = await window.api.saveAndSend({
    portPath: portSelect.value,
    baudRate: baudSelect.value,
    settings
  });

  if (result.success) {
    statusDiv.textContent = 'Успешно сохранено и отправлено в устройство!';
  } else {
    statusDiv.textContent = `Ошибка: ${result.error}`;
  }
  sendBtn.disabled = false;
});

refreshBtn.addEventListener('click', loadPorts);
loadPorts();
