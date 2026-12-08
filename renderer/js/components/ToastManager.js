/**
 * @file ToastManager.js
 * @description OOP toast notification manager for instant user feedback.
 */

class ToastManager {
    /**
     * @param {string} containerId - DOM ID of the toast container.
     */
    constructor(containerId = 'toast-container') {
        this.container = document.getElementById(containerId);
    }

    /**
     * Display a temporary toast notification.
     * @param {string} message - Message to show.
     * @param {'info'|'success'|'error'} [type='info'] - Visual style.
     * @param {number} [duration=3000] - Auto-dismiss delay in milliseconds.
     */
    show(message, type = 'info', duration = 3000) {
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.textContent = message;
        this.container.appendChild(el);

        setTimeout(() => {
            el.remove();
        }, duration);
    }
}
