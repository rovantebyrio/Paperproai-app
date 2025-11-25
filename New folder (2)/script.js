/**
 * script.js
 *
 * This file contains all the JavaScript logic for the PaperPro AI application.
 * It handles UI interactions, image processing, PDF generation and manipulation,
 * simulated AI document generation, and OCR functionality.
 */

// --- Global State & DOM Elements ---

document.addEventListener('DOMContentLoaded', () => {
    // --- App State ---
    let uploadedImages = [];
    let currentPdfDoc = null;
    let ocrImageFile = null;


    // PDF Tools
    const pdfUploadTool = document.getElementById('pdfUploadTool');
    const pdfToolPreview = document.getElementById('pdfToolPreview');
    const watermarkText = document.getElementById('watermarkText');
    const applyWatermarkButton = document.getElementById('applyWatermarkButton');
    const rotatePdfButton = document.getElementById('rotatePdfButton');
    const exportEditedPdfButton = document.getElementById('exportEditedPdfButton');
    const pdfToolStatusMessage = document.getElementById('pdfToolStatusMessage');

    // AI Documents
    const aiPrompt = document.getElementById('aiPrompt');
    const generateAiDocButton = document.getElementById('generateAiDocButton');
    const aiGeneratedText = document.getElementById('aiGeneratedText');
    const downloadTxtButton = document.getElementById('downloadTxtButton');
    const downloadPdfAiButton = document.getElementById('downloadPdfAiButton');
    const aiDocStatusMessage = document.getElementById('aiDocStatusMessage');

    // OCR
    const imageUploadOcr = document.getElementById('imageUploadOcr');
    const ocrImagePreview = document.getElementById('ocrImagePreview');
    const ocrImagePlaceholder = document.getElementById('ocrImagePlaceholder');
    const runOcrButton = document.getElementById('runOcrButton');
    const ocrExtractedText = document.getElementById('ocrExtractedText');
    const copyTextButton = document.getElementById('copyTextButton');
    const ocrStatusMessage = document.getElementById('ocrStatusMessage');


    // --- Utility Functions ---

    /**
     * Displays a status message for a short duration.
     * @param {HTMLElement} element - The status message element.
     * @param {string} message - The text to display.
     * @param {'info'|'success'|'error'} type - The message type.
     */


    // --- Feature: PDF Tools ---
    
    function setupPdfTools() {
        pdfUploadTool.addEventListener('change', async (event) => {
            const file = event.target.files[0];
            if (!file || file.type !== 'application/pdf') {
                showStatus(pdfToolStatusMessage, 'Please upload a valid PDF.', 'error');
                return;
            }
            const { showStatus } = await import('./ui.js');
            showStatus(pdfToolStatusMessage, 'Loading PDF...', 'info');
            try {
                const pdfBytes = await file.arrayBuffer();
                currentPdfDoc = await PDFLib.PDFDocument.load(pdfBytes);
                pdfToolPreview.textContent = `Loaded: ${file.name} (${currentPdfDoc.getPageCount()} pages)`;
                showStatus(pdfToolStatusMessage, 'PDF loaded successfully.', 'success');
                updatePdfButtons();
            } catch (e) {
                showStatus(pdfToolStatusMessage, 'Could not load PDF.', 'error');
                currentPdfDoc = null;
                updatePdfButtons();
            }
        });

        applyWatermarkButton.addEventListener('click', addPdfWatermark);
        rotatePdfButton.addEventListener('click', rotateFirstPdfPage);
        exportEditedPdfButton.addEventListener('click', exportEditedPdf);
    }
    
    async function addPdfWatermark() {
        if (!currentPdfDoc) return;
        const text = watermarkText.value.trim();
        if (!text) {
            showStatus(pdfToolStatusMessage, 'Enter watermark text.', 'error');
            return;
        }
        showStatus(pdfToolStatusMessage, 'Adding watermark...', 'info');
        
        const font = await currentPdfDoc.embedFont(PDFLib.StandardFonts.HelveticaBold);
        currentPdfDoc.getPages().forEach(page => {
            const { width, height } = page.getSize();
            page.drawText(text, {
                x: width / 4,
                y: height / 2,
                font,
                size: 50,
                color: PDFLib.rgb(0.9, 0.7, 0.2),
                opacity: 0.3,
                rotate: PDFLib.degrees(-45),
            });
        });
        showStatus(pdfToolStatusMessage, 'Watermark added.', 'success');
    }

    async function rotateFirstPdfPage() {
        if (!currentPdfDoc) return;
        const firstPage = currentPdfDoc.getPage(0);
        if (firstPage) {
            const currentRotation = firstPage.getRotation().angle;
            firstPage.setRotation(PDFLib.degrees(currentRotation + 90));
            showStatus(pdfToolStatusMessage, 'First page rotated.', 'success');
        }
    }
    
    async function exportEditedPdf() {
        if (!currentPdfDoc) return;
        showStatus(pdfToolStatusMessage, 'Exporting PDF...', 'info');
        const pdfBytes = await currentPdfDoc.save();
        const blob = new Blob([pdfBytes], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'PaperPro_Edited.pdf';
        a.click();
        URL.revokeObjectURL(url);
        showStatus(pdfToolStatusMessage, 'PDF downloaded!', 'success');
    }

    function updatePdfButtons() {
        const hasPdf = !!currentPdfDoc;
        applyWatermarkButton.disabled = !hasPdf;
        rotatePdfButton.disabled = !hasPdf;
        exportEditedPdfButton.disabled = !hasPdf;
    }


    // --- Feature: AI Documents ---
    
    function setupAiDocs() {
        generateAiDocButton.addEventListener('click', async () => {
            const prompt = aiPrompt.value.trim();
            if (!prompt) {
                showStatus(aiDocStatusMessage, 'Please enter a prompt.', 'error');
                return;
            }
            showStatus(aiDocStatusMessage, 'Simulating AI generation...', 'info');
            generateAiDocButton.disabled = true;
            aiGeneratedText.value = "Thinking...";
            
            await new Promise(resolve => setTimeout(resolve, 1500)); // Simulate delay
            
            aiGeneratedText.value = `This is a simulated AI response for the prompt: "${prompt}". In a real application, this text would come from a secure backend connected to an AI model.`;
            showStatus(aiDocStatusMessage, 'Document generated!', 'success');
            generateAiDocButton.disabled = false;
            updateAiButtons();
        });

        downloadTxtButton.addEventListener('click', downloadAiTextAsTxt);
        downloadPdfAiButton.addEventListener('click', downloadAiTextAsPdf);
    }
    
    function downloadAiTextAsTxt() {
        const text = aiGeneratedText.value;
        if (!text) return;
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'PaperPro_AI.txt';
        a.click();
        URL.revokeObjectURL(url);
    }

    function downloadAiTextAsPdf() {
        const text = aiGeneratedText.value;
        if (!text) return;
        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();
        const lines = doc.splitTextToSize(text, doc.internal.pageSize.getWidth() - 20);
        doc.text(lines, 10, 10);
        doc.save('PaperPro_AI.pdf');
    }

    function updateAiButtons() {
        const hasText = aiGeneratedText.value.length > 0;
        downloadTxtButton.disabled = !hasText;
        downloadPdfAiButton.disabled = !hasText;
    }


    // --- Feature: OCR ---
    
    function setupOcr() {
        imageUploadOcr.addEventListener('change', async (event) => {
            const file = event.target.files[0];
            if (!file || !file.type.startsWith('image/')) {
                showStatus(ocrStatusMessage, 'Please select an image file.', 'error');
                return;
            }
            const { readFileAsDataURL } = await import('./utils.js');
            ocrImageFile = file;
            try {
                const dataURL = await readFileAsDataURL(file);
                ocrImagePreview.src = dataURL;
                ocrImagePreview.style.display = 'block';
                ocrImagePlaceholder.style.display = 'none';
                showStatus(ocrStatusMessage, 'Image loaded, ready to run OCR.', 'info');
            } catch (e) {
                showStatus(ocrStatusMessage, 'Failed to load image.', 'error');
            }
            updateOcrButtons();
        });

        runOcrButton.addEventListener('click', runOcr);
        copyTextButton.addEventListener('click', copyOcrText);
    }
    
    async function runOcr() {
        if (!ocrImageFile) return;
        showStatus(ocrStatusMessage, 'Running OCR, please wait...', 'info');
        runOcrButton.disabled = true;
        ocrExtractedText.value = "Recognizing text...";

        try {
            const { data: { text } } = await Tesseract.recognize(ocrImageFile, 'eng');
            ocrExtractedText.value = text.trim();
            showStatus(ocrStatusMessage, 'OCR complete!', 'success');
        } catch (e) {
            ocrExtractedText.value = 'OCR failed. Please try again.';
            showStatus(ocrStatusMessage, 'OCR failed.', 'error');
        }
        runOcrButton.disabled = false;
        updateOcrButtons();
    }

    function copyOcrText() {
        const text = ocrExtractedText.value;
        if (!text) return;
        navigator.clipboard.writeText(text)
            .then(() => showStatus(ocrStatusMessage, 'Text copied to clipboard!', 'success'))
            .catch(() => showStatus(ocrStatusMessage, 'Failed to copy text.', 'error'));
    }

    function updateOcrButtons() {
        runOcrButton.disabled = !ocrImageFile;
        copyTextButton.disabled = ocrExtractedText.value.length === 0;
    }

});
