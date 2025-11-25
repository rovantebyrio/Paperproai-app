/**
 * scan-import.js
 *
 * Handles all logic for the "Scan & Import" feature, including
 * image uploading, previewing, filtering, and conversion to PDF.
 */

import { showStatus } from '../ui.js';

// State specific to this feature
let uploadedImages = [];

/**
 * Reads a file and returns its content as a Data URL.
 * @param {File} file - The file to read.
 * @returns {Promise<string>} A promise that resolves with the data URL.
 */
function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = (error) => reject(error);
        reader.readAsDataURL(file);
    });
}

function renderImagePreview(file, dataURL, elements) {
    const id = `img-${Date.now()}-${Math.random()}`;
    const previewItem = document.createElement('div');
    previewItem.className = 'image-preview-item';
    previewItem.dataset.id = id;

    const img = document.createElement('img');
    img.src = dataURL;
    img.alt = file.name;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-image';
    removeBtn.innerHTML = '&times;';
    removeBtn.onclick = () => {
        uploadedImages = uploadedImages.filter(item => item.id !== id);
        previewItem.remove();
        updateScanButtons(elements);
    };

    previewItem.append(img, removeBtn);
    elements.scanImagePreviewGrid.appendChild(previewItem);
    uploadedImages.push({ id, file, dataURL });
}

async function applyImageFilter(elements) {
    const filter = elements.filterSelect.value;
    showStatus(elements.scanStatusMessage, 'Applying filter...', 'info');

    for (const imgItem of uploadedImages) {
        const previewElement = elements.scanImagePreviewGrid.querySelector(`[data-id="${imgItem.id}"] img`);
        if (previewElement) {
            previewElement.style.filter = filter === 'grayscale' ? 'grayscale(100%)' : 'none';
        }
    }
    showStatus(elements.scanStatusMessage, 'Filter preview applied.', 'success');
}

async function convertImagesToPdf(elements) {
    if (uploadedImages.length === 0) {
        showStatus(elements.scanStatusMessage, 'No images to convert.', 'error');
        return;
    }
    showStatus(elements.scanStatusMessage, 'Generating PDF...', 'info');
    elements.convertToPdfButton.disabled = true;

    // Note: We are still using the global jspdf object.
    // This will be replaced when we install it via npm.
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('p', 'mm', 'a4');
    const filter = elements.filterSelect.value;

    for (let i = 0; i < uploadedImages.length; i++) {
        if (i > 0) doc.addPage();

        const img = new Image();
        img.src = uploadedImages[i].dataURL;
        await new Promise(r => img.onload = r);

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = img.width;
        canvas.height = img.height;
        if (filter === 'grayscale') {
            ctx.filter = 'grayscale(100%)';
        }
        ctx.drawImage(img, 0, 0);

        const imgData = canvas.toDataURL('image/jpeg');

        const { width, height } = doc.internal.pageSize;
        const ratio = Math.min(width / canvas.width, height / canvas.height);
        doc.addImage(imgData, 'JPEG', (width - canvas.width * ratio) / 2, (height - canvas.height * ratio) / 2, canvas.width * ratio, canvas.height * ratio);
    }

    doc.save('PaperPro_Scanned.pdf');
    showStatus(elements.scanStatusMessage, 'PDF downloaded!', 'success');
    elements.convertToPdfButton.disabled = false;
}

function updateScanButtons(elements) {
    const hasImages = uploadedImages.length > 0;
    elements.applyFilterButton.disabled = !hasImages;
    elements.convertToPdfButton.disabled = !hasImages;
}

export function setupScanAndImport(elements) {
    elements.imageUploadScan.addEventListener('change', async (event) => {
        const files = event.target.files;
        if (!files.length) return;

        for (const file of files) {
            if (!file.type.startsWith('image/')) {
                showStatus(elements.scanStatusMessage, `Skipped non-image file: ${file.name}`, 'error');
                continue;
            }
            try {
                const dataURL = await readFileAsDataURL(file);
                renderImagePreview(file, dataURL, elements);
            } catch (error) {
                showStatus(elements.scanStatusMessage, `Error reading ${file.name}`, 'error');
            }
        }
        updateScanButtons(elements);
    });

    elements.applyFilterButton.addEventListener('click', () => applyImageFilter(elements));
    elements.convertToPdfButton.addEventListener('click', () => convertImagesToPdf(elements));
    updateScanButtons(elements);
}