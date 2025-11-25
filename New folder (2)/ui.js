/**
 * ui.js
 *
 * Contains general UI-related functions for the application,
 * such as tab switching and status messages.
 */

/**
 * Displays a status message for a short duration.
 * @param {HTMLElement} element - The status message element.
 * @param {string} message - The text to display.
 * @param {'info'|'success'|'error'} type - The message type.
 */
export function showStatus(element, message, type = 'info') {
    if (!element) return;
    element.textContent = message;
    element.className = `status-message show ${type}`;
    setTimeout(() => {
        element.className = 'status-message';
    }, 4000);
}

/**
 * Sets up the main tab navigation functionality.
 * @param {NodeListOf<HTMLButtonElement>} tabButtons - The tab buttons.
 * @param {NodeListOf<HTMLElement>} tabContents - The content sections for each tab.
 */
export function setupTabSwitching(tabButtons, tabContents) {
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTabId = button.dataset.tab;

            tabButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');

            tabContents.forEach(content => {
                content.classList.toggle('active', content.id === targetTabId);
            });
        });
    });
}