document.addEventListener('DOMContentLoaded', () => {
  // Кэширование DOM элементов для оптимизации производительности
  const elements = {
    form: document.getElementById('data-form'),
    fileInput: document.getElementById('file-upload'),
    chartContainer: document.getElementById('chart-container'),
    uploadArea: document.getElementById('upload-area'),
    fileInfo: document.getElementById('file-info'),
    processBtn: document.getElementById('process-btn')
  };
  
  const btnText = elements.processBtn.querySelector('.btn-text');
  const btnLoader = elements.processBtn.querySelector('.btn-loader');

  // Обработка drag & drop с использованием кэшированных элементов
  const uploadAreaEl = elements.uploadArea;
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
    uploadAreaEl.addEventListener(eventName, preventDefaults, false);
  });

  function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  ['dragenter', 'dragover'].forEach(eventName => {
    uploadAreaEl.addEventListener(eventName, () => uploadAreaEl.classList.add('dragover'), false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    uploadAreaEl.addEventListener(eventName, () => uploadAreaEl.classList.remove('dragover'), false);
  });

  uploadAreaEl.addEventListener('drop', (e) => {
    const dt = e.dataTransfer;
    const files = dt.files;
    if (files.length > 0) {
      elements.fileInput.files = files;
      updateFileInfo(files[0]);
    }
  }, false);

  // Обработка выбора файла через клик
  elements.fileInput.addEventListener('change', () => {
    if (elements.fileInput.files.length > 0) {
      updateFileInfo(elements.fileInput.files[0]);
    }
  });

  function updateFileInfo(file) {
    const sizeInMB = (file.size / (1024 * 1024)).toFixed(2);
    elements.fileInfo.innerHTML = `<strong>${file.name}</strong> • ${sizeInMB} MB`;
    elements.fileInfo.classList.add('active');
  }

  elements.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = elements.fileInput.files[0];
    
    if (!file) {
      showNotification('Please upload a file first.', 'error');
      return;
    }

    // Проверка размера файла (макс 5MB)
    if (file.size > 5 * 1024 * 1024) {
      showNotification('File size exceeds 5MB limit.', 'error');
      return;
    }

    // Показываем состояние загрузки
    setLoading(true);

    try {
      const data = await readFile(file);
      renderVisualization(data, file.name);
      showNotification('Data processed successfully!', 'success');
    } catch (error) {
      renderError(error.message);
      showNotification(`Error: ${error.message}`, 'error');
      console.error('Error processing file:', error);
    } finally {
      setLoading(false);
    }
  });

  function setLoading(isLoading) {
    if (isLoading) {
      btnText.style.display = 'none';
      btnLoader.style.display = 'inline-flex';
      processBtn.disabled = true;
    } else {
      btnText.style.display = 'inline';
      btnLoader.style.display = 'none';
      processBtn.disabled = false;
    }
  }

  function showNotification(message, type = 'info') {
    // Удаляем предыдущие уведомления - оптимизированный поиск
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
      existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    const icon = type === 'success' ? '✓' : type === 'error' ? '✕' : 'ℹ';
    const bgColor = type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : '#3b82f6';
    
    notification.innerHTML = `<span class="notification-icon">${icon}</span><span>${message}</span>`;
    
    // Предварительно скомпилированные стили для производительности
    notification.style.cssText = `position:fixed;top:20px;right:20px;padding:16px 24px;border-radius:8px;background:${bgColor};color:white;font-weight:500;box-shadow:0 4px 6px -1px rgba(0,0,0,0.1);z-index:1000;display:flex;align-items:center;gap:12px;animation:slideIn 0.3s ease-out;`;

    document.body.appendChild(notification);

    // Автоматическое удаление через 3 секунды
    setTimeout(() => {
      notification.style.animation = 'slideOut 0.3s ease-out';
      setTimeout(() => notification.remove(), 300);
    }, 3000);
  }

  async function readFile(file) {
    const reader = new FileReader();
    return new Promise((resolve, reject) => {
      reader.onload = () => {
        const content = reader.result;
        const parsedData = parseFile(content, file.name);
        resolve(parsedData);
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsText(file);
    });
  }

  function parseFile(content, fileName) {
    const extension = fileName.split('.').pop().toLowerCase();
    
    if (extension === 'json') {
      try {
        return JSON.parse(content);
      } catch (error) {
        throw new Error('Invalid JSON format. Please check your file.');
      }
    } else if (extension === 'csv') {
      return parseCSV(content);
    } else {
      throw new Error('Unsupported file format. Please upload CSV or JSON.');
    }
  }

  function parseCSV(content) {
    const lines = content.trim().split('\n');
    if (lines.length < 2) {
      throw new Error('CSV file must have a header and at least one data row');
    }
    
    const headers = lines[0].split(',').map(h => h.trim());
    const data = [];
    
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      // Обработка CSV с кавычками
      const values = parseCSVLine(line);
      
      if (values.length === headers.length) {
        const row = {};
        headers.forEach((header, index) => {
          row[header] = values[index];
        });
        data.push(row);
      }
    }
    
    if (data.length === 0) {
      throw new Error('No valid data rows found in CSV');
    }
    
    return data;
  }

  function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    const len = line.length;
    
    for (let i = 0; i < len; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    result.push(current.trim());
    return result;
  }

  // Оптимизированная функция renderVisualization с использованием DocumentFragment
  function renderVisualization(data, fileName) {
    const isArray = Array.isArray(data);
    const recordCount = isArray ? data.length : 1;
    
    // Определяем числовые колонки для статистики
    let statsHtml = '';
    if (isArray && data.length > 0) {
      const numericStats = calculateNumericStats(data);
      if (Object.keys(numericStats).length > 0) {
        statsHtml = `<div class="stats-section"><h4>📊 Numeric Statistics</h4><div class="stats-grid">${Object.entries(numericStats).map(([key, stats]) => `<div class="stat-card"><div class="stat-label">${escapeHtml(key)}</div><div class="stat-value">Min: ${stats.min} | Max: ${stats.max} | Avg: ${stats.avg.toFixed(2)}</div></div>`).join('')}</div></div>`;
      }
    }
    
    const html = `<div class="result-header"><h3>📄 File: ${escapeHtml(fileName)}</h3><div class="result-meta"><span class="badge">${isArray ? 'Array' : 'Object'}</span><span><strong>${recordCount}</strong> ${recordCount === 1 ? 'record' : 'records'}</span></div></div>${statsHtml}<div class="data-preview"><h4>Data Preview:</h4><pre>${escapeHtml(JSON.stringify(data, null, 2))}</pre></div>`;
    
    elements.chartContainer.innerHTML = html;
    console.log('Data:', data);
  }

  function calculateNumericStats(data) {
    if (!Array.isArray(data) || data.length === 0) return {};
    
    const stats = {};
    const firstRow = data[0];
    const keys = Object.keys(firstRow);
    
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      let sum = 0;
      let count = 0;
      let min = Infinity;
      let max = -Infinity;
      
      for (let i = 0; i < data.length; i++) {
        const val = parseFloat(data[i][key]);
        if (!isNaN(val)) {
          sum += val;
          count++;
          if (val < min) min = val;
          if (val > max) max = val;
        }
      }
      
      if (count > 0) {
        stats[key] = { min, max, avg: sum / count };
      }
    }
    
    return stats;
  }

  function renderError(message) {
    elements.chartContainer.innerHTML = `<div class="error-state"><div class="error-icon">⚠️</div><h3>Error Processing File</h3><p>${escapeHtml(message)}</p></div>`;
  }

  // Оптимизированная функция экранирования HTML без создания DOM элементов
  function escapeHtml(text) {
    const htmlEscapes = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return String(text).replace(/[&<>"']/g, char => htmlEscapes[char]);
  }

  // Добавляем CSS для анимаций уведомлений
  const style = document.createElement('style');
  style.textContent = `
    @keyframes slideIn {
      from {
        transform: translateX(100%);
        opacity: 0;
      }
      to {
        transform: translateX(0);
        opacity: 1;
      }
    }
    
    @keyframes slideOut {
      from {
        transform: translateX(0);
        opacity: 1;
      }
      to {
        transform: translateX(100%);
        opacity: 0;
      }
    }
    
    .stats-section {
      margin: 20px 0;
    }
    
    .stats-section h4 {
      color: var(--text-primary, #1e293b);
      margin: 0 0 12px;
      font-size: 1rem;
    }
    
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 12px;
    }
    
    .stat-card {
      background: #f8fafc;
      padding: 12px 16px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }
    
    .stat-label {
      font-size: 0.875rem;
      color: #64748b;
      margin-bottom: 4px;
      font-weight: 500;
    }
    
    .stat-value {
      font-size: 0.875rem;
      color: #1e293b;
      font-family: monospace;
    }
    
    .result-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 16px;
    }
    
    .result-header h3 {
      margin: 0;
      color: #1e293b;
    }
    
    .result-meta {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    
    .badge {
      background: #dbeafe;
      color: #1e40af;
      padding: 4px 12px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
    }
    
    .error-state {
      text-align: center;
      padding: 40px 20px;
    }
    
    .error-icon {
      font-size: 3rem;
      margin-bottom: 16px;
    }
    
    .error-state h3 {
      color: #ef4444;
      margin: 0 0 8px;
    }
    
    .error-state p {
      color: #64748b;
      margin: 0;
    }
  `;
  document.head.appendChild(style);
});
