 const WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbxtu1BIuCJKcFSA5XORw2u_zD_6bNtQjEDrtCLPEIVZ0K9_t88W5cAt_SC254KRDkX0hw/exec';
let parsedRows = [];

function normalizeHeader(h) {
  return String(h || '').trim().toUpperCase().replace(/\s+/g, ' ');
}

function setStatus(message, type = '') {
  const status = document.getElementById('status');
  status.textContent = message;
  status.className = type;
}

function formatDateValue(value) {
  if (value instanceof Date) return value.toISOString().split('T')[0];
  if (value === '' || value == null) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString().split('T')[0];
}

function parseFile(file) {
  const uploadBtn = document.getElementById('uploadBtn');
  const dropzone = document.getElementById('dropzone');
  const tbody = document.querySelector('#previewTable tbody');
  const emptyState = document.getElementById('emptyState');
  const dropTitle = document.getElementById('dropTitle');
  const dropSub = document.getElementById('dropSub');

  parsedRows = [];
  tbody.innerHTML = '';
  uploadBtn.disabled = true;
  emptyState.style.display = 'grid';

  if (!file) return;
  if (!/\.(xlsx|xls)$/i.test(file.name)) {
    setStatus('Please select an .xlsx or .xls file.', 'error');
    return;
  }

  dropzone.classList.add('has-file');
  dropTitle.textContent = file.name;
  dropSub.textContent = 'Reading spreadsheet...';
  setStatus('Reading spreadsheet...');

  const reader = new FileReader();
  reader.onload = function (evt) {
    try {
      const data = new Uint8Array(evt.target.result);
      const workbook = XLSX.read(data, { type: 'array', cellDates: true });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const rawJson = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

      if (rawJson.length === 0) {
        setStatus('The selected Excel file has no data rows.', 'error');
        dropSub.textContent = 'Choose another spreadsheet';
        return;
      }

      parsedRows = rawJson.map(row => {
        const mapped = {};
        for (const key in row) mapped[normalizeHeader(key)] = row[key];
        let timestamp = '';
        if (mapped['TIMESTAMP']) {
          const date = new Date(mapped['TIMESTAMP']);
          timestamp = Number.isNaN(date.getTime()) ? String(mapped['TIMESTAMP']) : date.toISOString();
        }
        return {
          timestamp,
          operationDate: formatDateValue(mapped['OPERATION DATE']),
          customerName: mapped['CUSTOMER NAME'] || '',
          customerId: mapped['CUSTOMER ID'] || '',
          productName: mapped['PRODUCT NAME'] || '',
          billNo: mapped['BILL NO'] || '',
          transpoterName: mapped['TRANSPOTER NAME'] || mapped['TRANSPORTER NAME'] || '',
          typeOfDispatch: mapped['TYPE OF DISPATCH'] || '',
          docketNo: mapped['DOCKET NO'] || '',
          batchNo: mapped['BATCH NO'] || '',
          stockOutQty: mapped['STOCK - OUT QTY'] || mapped['STOCK-OUT QTY'] || '',
          image: mapped['IMAGE'] || '',
          remark: mapped['REMARK'] || ''
        };
      });

      parsedRows.forEach(row => {
        const tr = document.createElement('tr');
        [
          row.timestamp || '(Auto)', row.operationDate, row.customerName, row.customerId,
          row.productName, row.billNo, row.transpoterName, row.typeOfDispatch,
          row.docketNo, row.batchNo, row.stockOutQty, row.image, row.remark
        ].forEach(value => {
          const td = document.createElement('td');
          td.textContent = value;
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });

      emptyState.style.display = 'none';
      uploadBtn.disabled = false;
      dropSub.textContent = `${parsedRows.length} row${parsedRows.length === 1 ? '' : 's'} ready to review`;
      setStatus(`Ready to upload ${parsedRows.length} row${parsedRows.length === 1 ? '' : 's'}.`, 'ready');
    } catch (err) {
      setStatus('Error reading Excel file: ' + err.message, 'error');
      dropSub.textContent = 'Choose another spreadsheet';
    }
  };

  reader.onerror = () => setStatus('The file could not be read.', 'error');
  reader.readAsArrayBuffer(file);
}

const excelInput = document.getElementById('excelInput');
excelInput.addEventListener('change', event => parseFile(event.target.files[0]));

document.querySelectorAll('[data-scroll]').forEach(button => {
  button.addEventListener('click', () => {
    const preview = document.getElementById('previewWrap');
    const direction = button.dataset.scroll;
    const distance = Math.max(220, Math.floor(
      direction === 'left' || direction === 'right' ? preview.clientWidth * 0.7 : preview.clientHeight * 0.7
    ));
    preview.scrollBy({
      left: direction === 'left' ? -distance : direction === 'right' ? distance : 0,
      top: direction === 'up' ? -distance : direction === 'down' ? distance : 0,
      behavior: 'smooth'
    });
  });
});

const dropzone = document.getElementById('dropzone');
dropzone.addEventListener('dragenter', event => {
  event.preventDefault();
  dropzone.classList.add('dragging');
});
dropzone.addEventListener('dragover', event => event.preventDefault());
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragging'));
dropzone.addEventListener('drop', event => {
  event.preventDefault();
  dropzone.classList.remove('dragging');
  if (event.dataTransfer.files[0]) parseFile(event.dataTransfer.files[0]);
});
dropzone.addEventListener('keydown', event => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    excelInput.click();
  }
});

document.getElementById('uploadBtn').addEventListener('click', async function () {
  if (parsedRows.length === 0) return;
  const uploadBtn = this;
  const uploadLabel = document.getElementById('uploadLabel');
  uploadBtn.disabled = true;
  uploadLabel.innerHTML = '<span class="spinner" aria-hidden="true"></span><span>Saving rows...</span>';
  setStatus('Saving rows to Google Sheet...');

  try {
    const response = await fetch(WEB_APP_URL, {
      method: 'POST',
      body: JSON.stringify({ rows: parsedRows })
    });
    const result = await response.json();
    if (result.status === 'success') {
      setStatus(`Upload complete: saved ${result.inserted} row${result.inserted === 1 ? '' : 's'} successfully.`, 'ready');
      excelInput.value = '';
      parsedRows = [];
      document.querySelector('#previewTable tbody').innerHTML = '';
      document.getElementById('emptyState').style.display = 'grid';
      document.getElementById('dropzone').classList.remove('has-file');
      document.getElementById('dropTitle').textContent = 'Choose an Excel file';
      document.getElementById('dropSub').textContent = 'or drag and drop .xlsx or .xls here';
      uploadBtn.disabled = true;
    } else {
      setStatus('Error: ' + result.message, 'error');
      uploadBtn.disabled = false;
    }
  } catch (err) {
    setStatus('Upload failed: ' + err.message, 'error');
    uploadBtn.disabled = false;
  } finally {
    uploadLabel.textContent = 'Save to Google Sheet';
  }
});

document.getElementById('templateBtn').addEventListener('click', function () {
  const headers = [[
    'Timestamp','OPERATION DATE','CUSTOMER NAME','CUSTOMER ID','PRODUCT NAME','BILL NO',
    'TRANSPOTER NAME','TYPE OF DISPATCH','DOCKET NO','BATCH NO','STOCK - OUT QTY','IMAGE','REMARK'
  ]];
  const ws = XLSX.utils.aoa_to_sheet(headers);
  ws['!cols'] = headers[0].map((_, i) => ({ wch: i === 12 ? 24 : 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Template');
  XLSX.writeFile(wb, 'Stock_Out_Template.xlsx');
});
