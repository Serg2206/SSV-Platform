document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('data-form');
  const fileInput = document.getElementById('file-upload');
  const chartContainer = document.getElementById('chart-container');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const file = fileInput.files[0];
    if (!file) {
      alert('Please upload a file.');
      return;
    }

    try {
      const data = await readFile(file);
      renderVisualization(data, file.name);
    } catch (error) {
      chartContainer.innerHTML = `<p style="color: red;">Error: ${error.message}</p>`;
      console.error('Error processing file:', error);
    }
  });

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
        throw new Error('Invalid JSON format');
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
      const values = lines[i].split(',').map(v => v.trim());
      if (values.length === headers.length) {
        const row = {};
        headers.forEach((header, index) => {
          row[header] = values[index];
        });
        data.push(row);
      }
    }
    
    return data;
  }

  function renderVisualization(data, fileName) {
    const isArray = Array.isArray(data);
    const recordCount = isArray ? data.length : 1;
    
    let html = `
      <h3>File: ${fileName}</h3>
      <p><strong>Records:</strong> ${recordCount}</p>
      <div class="data-preview">
        <h4>Data Preview:</h4>
        <pre>${JSON.stringify(data, null, 2)}</pre>
      </div>
    `;
    
    chartContainer.innerHTML = html;
    console.log('Data:', data);
  }
});
