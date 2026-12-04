const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbwshGpeJMeIParlgMunSyL8cVrfZjKczZD0X96hcqdmtFaZpuDX6ZhJtnGw33Wljk621Q/exec';

let chart = null;

document.addEventListener('DOMContentLoaded', () => {
  const now = new Date();
  now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
  document.getElementById('timestamp').value = now.toISOString().slice(0, 16);

  if (localStorage.getItem('vitalis_last_user')) {
    document.getElementById('username').value = localStorage.getItem('vitalis_last_user');
  }
  if (localStorage.getItem('vitalis_last_age')) {
    document.getElementById('age').value = localStorage.getItem('vitalis_last_age');
  }

  toggleInputs();
  initChart();
  updateChart();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js');
  }
});

function toggleInputs() {
  document.getElementById('groupPeso').style.display = document.getElementById('chkPeso').checked ? 'block' : 'none';
  document.getElementById('groupMusculo').style.display = document.getElementById('chkMusculo').checked ? 'block' : 'none';
  document.getElementById('groupGrasa').style.display = document.getElementById('chkGrasa').checked ? 'block' : 'none';
  document.getElementById('groupImc').style.display = document.getElementById('chkImc').checked ? 'block' : 'none';
  document.getElementById('groupPgc').style.display = document.getElementById('chkPgc').checked ? 'block' : 'none';

  if (chart) updateChart();
}

document.getElementById('healthForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const username = document.getElementById('username').value.trim();
  const age = Number(document.getElementById('age').value) || null;

  localStorage.setItem('vitalis_last_user', username);
  if (age) localStorage.setItem('vitalis_last_age', age);

  const record = {
    id: Date.now(),
    usuario: username,
    edad: age,
    timestamp: document.getElementById('timestamp').value,
    peso: document.getElementById('chkPeso').checked ? parseFloat(document.getElementById('peso').value) || null : null,
    musculo: document.getElementById('chkMusculo').checked ? parseFloat(document.getElementById('musculo').value) || null : null,
    grasa: document.getElementById('chkGrasa').checked ? parseFloat(document.getElementById('grasa').value) || null : null,
    imc: document.getElementById('chkImc').checked ? parseFloat(document.getElementById('imc').value) || null : null,
    pgc: document.getElementById('chkPgc').checked ? parseFloat(document.getElementById('pgc').value) || null : null,
  };

  // 1. Guardar localmente en el dispositivo
  const logs = JSON.parse(localStorage.getItem('vitalis_logs') || '[]');
  logs.push(record);
  logs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  localStorage.setItem('vitalis_logs', JSON.stringify(logs));

  // 2. Enviar a Google Sheets (sin cabecera Content-Type para evitar bloqueo CORS)
  // 2. Enviar a Google Sheets por parámetros URL (evita el error 401 por redirección POST)
  try {
    const params = new URLSearchParams(record).toString();
    await fetch(`${GOOGLE_SCRIPT_URL}?${params}`, {
      method: 'GET',
      mode: 'no-cors'
    });
    alert('Evaluación guardada en VitalisNutricion.');
  } catch (err) {
    console.error('Error al enviar a la nube:', err);
    alert('Evaluación guardada localmente (Sin conexión a internet).');
  }

  // Limpiar campos numéricos
  document.getElementById('peso').value = '';
  document.getElementById('musculo').value = '';
  document.getElementById('grasa').value = '';
  document.getElementById('imc').value = '';
  document.getElementById('pgc').value = '';

  updateChart();
});

function initChart() {
  const ctx = document.getElementById('healthChart').getContext('2d');
  chart = new Chart(ctx, {
    type: 'line',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: { x: { type: 'category' } }
    }
  });
}

function updateChart() {
  const logs = JSON.parse(localStorage.getItem('vitalis_logs') || '[]');
  const labels = logs.map(l => new Date(l.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }));

  const datasets = [];

  if (document.getElementById('chkPeso').checked) {
    datasets.push({
      label: 'Peso (kg)',
      data: logs.map(l => l.peso),
      borderColor: '#059669',
      tension: 0.2
    });
  }

  if (document.getElementById('chkMusculo').checked) {
    datasets.push({
      label: 'Músculo Esq. (kg)',
      data: logs.map(l => l.musculo),
      borderColor: '#2563eb',
      tension: 0.2
    });
  }

  if (document.getElementById('chkGrasa').checked) {
    datasets.push({
      label: 'Grasa Corp. (kg)',
      data: logs.map(l => l.grasa),
      borderColor: '#f59e0b',
      tension: 0.2
    });
  }

  if (document.getElementById('chkImc').checked) {
    datasets.push({
      label: 'IMC',
      data: logs.map(l => l.imc),
      borderColor: '#8b5cf6',
      tension: 0.2
    });
  }

  if (document.getElementById('chkPgc').checked) {
    datasets.push({
      label: 'PGC (%)',
      data: logs.map(l => l.pgc),
      borderColor: '#ef4444',
      tension: 0.2
    });
  }

  chart.data.labels = labels;
  chart.data.datasets = datasets;
  chart.update();
}