/**
 * main.js
 *
 * This is the main entry point for the PaperPro AI application.
 * It handles the initialization of the app and wires up all the features.
 */

document.addEventListener('DOMContentLoaded', () => {
  // --- Tab Navigation ---
  function setupTabSwitching() {
    const tabButtons = document.querySelectorAll('.tab-button');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
      button.addEventListener('click', () => {
        const tabId = button.dataset.tab;

        // Update button active state
        tabButtons.forEach(btn => btn.classList.remove('active'));
        button.classList.add('active');

        // Update content active state
        tabContents.forEach(content => {
          if (content.id === tabId) {
            content.classList.add('active');
          } else {
            content.classList.remove('active');
          }
        });
      });
    });
  }

  // --- Scan & Import ---
  function setupScanAndImport() {
    const imageUpload = document.getElementById('imageUploadScan');
    const previewGrid = document.getElementById('scanImagePreviewGrid');
    const convertButton = document.getElementById('convertToPdfButton');
    const pageSizeSelect = document.getElementById('pageSizeSelect');
    const statusMessage = document.getElementById('scanStatusMessage');

    let imageFiles = []; // To store File objects

    // Handle file selection
    imageUpload.addEventListener('change', (event) => {
      const files = Array.from(event.target.files);
      files.forEach(file => {
        if (!file.type.startsWith('image/')) return;
        imageFiles.push(file);
        
        const reader = new FileReader();
        reader.onload = (e) => {
          const div = document.createElement('div');
          div.className = 'image-preview-item';
          div.innerHTML = `
            <img src="${e.target.result}" alt="${file.name}">
            <button class="remove-image" data-name="${file.name}">&times;</button>
          `;
          previewGrid.appendChild(div);
        };
        reader.readAsDataURL(file);
      });
      updateScanButtons();
    });

    // Handle image removal
    previewGrid.addEventListener('click', (event) => {
      if (event.target.classList.contains('remove-image')) {
        const fileName = event.target.dataset.name;
        imageFiles = imageFiles.filter(file => file.name !== fileName);
        event.target.parentElement.remove();
        updateScanButtons();
      }
    });

    // Handle PDF conversion
    convertButton.addEventListener('click', async () => {
      if (imageFiles.length === 0) return;

      showStatus('info', 'Generating PDF, please wait...', statusMessage);
      convertButton.disabled = true;

      // Ensure jsPDF is loaded
      if (typeof window.jspdf === 'undefined') {
        showStatus('error', 'Error: PDF library (jsPDF) not loaded.', statusMessage);
        convertButton.disabled = false;
        return;
      }
      const { jsPDF } = window.jspdf;

      try {
        const pageSize = pageSizeSelect.value;
        const doc = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: pageSize
        });

        for (let i = 0; i < imageFiles.length; i++) {
          if (i > 0) {
            doc.addPage();
          }
          const imgData = await fileToDataUrl(imageFiles[i]);
          const imgProps = doc.getImageProperties(imgData);
          const pdfWidth = doc.internal.pageSize.getWidth();
          const pdfHeight = doc.internal.pageSize.getHeight();
          const ratio = Math.min(pdfWidth / imgProps.width, pdfHeight / imgProps.height);
          const imgWidth = imgProps.width * ratio;
          const imgHeight = imgProps.height * ratio;
          const x = (pdfWidth - imgWidth) / 2;
          const y = (pdfHeight - imgHeight) / 2;
          doc.addImage(imgData, 'JPEG', x, y, imgWidth, imgHeight);
        }

        doc.save('PaperPro-Document.pdf');
        showStatus('success', 'PDF generated and downloaded successfully!', statusMessage);
      } catch (error) {
        console.error('PDF Generation Error:', error);
        showStatus('error', 'An error occurred while generating the PDF.', statusMessage);
      } finally {
        updateScanButtons();
      }
    });
  }

  // For now, we will define the functions directly here.
  // In the next steps, we will import them from separate modules.

  const launchScreen = document.getElementById('launch-screen');

  // --- App Initialization ---

  // --- Utility Functions ---
  function showStatus(type, message, element) {
    element.className = `status-message show ${type}`;
    element.textContent = message;
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  // --- Button State Management ---
  function updateScanButtons() {
    const imageCount = document.querySelectorAll('#scanImagePreviewGrid .image-preview-item').length;
    const convertButton = document.getElementById('convertToPdfButton');
    const applyFilterButton = document.getElementById('applyFilterButton');
    convertButton.disabled = imageCount === 0;
    applyFilterButton.disabled = imageCount === 0;
  }

  function init() {
    // Hide launch screen
    setTimeout(() => {
      if (launchScreen) {
        launchScreen.classList.add('hidden');
      }
    }, 500);

    // Setup features by calling their setup functions
    setupTabSwitching();
    setupScanAndImport();
    // setupPdfTools();
    // setupAiDocs();
    // setupOcr();

    // Set initial button states
    updateScanButtons();
    // updatePdfButtons(); // Placeholder for PDF tools
    // updateAiButtons();
    // updateOcrButtons();

    // Register Service Worker
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('service-worker.js')
          .then(reg => console.log('Service Worker registered.', reg))
          .catch(err => console.error('Service Worker registration failed:', err));
      });
    }
  }

  init();
});