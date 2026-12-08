/**
 * @file Formatter.js
 * @description Client-side OOP formatter for Vietnamese Dong (1.000.000 VND),
 * dates, and localized financial labels.
 */

class Formatter {
    /**
     * Format a number into "1.000.000 VND" style.
     * @param {number} amount - Monetary value in VND.
     * @param {boolean} [includeUnit=true] - Append " VND" suffix.
     * @returns {string}
     */
    static vnd(amount, includeUnit = true) {
        const numeric = Math.round(Number(amount) || 0);
        const sign = numeric < 0 ? '-' : '';
        const formatted = Math.abs(numeric)
            .toString()
            .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        return includeUnit ? `${sign}${formatted} VND` : `${sign}${formatted}`;
    }

    /**
     * Format YYYY-MM-DD into DD/MM/YYYY for Vietnamese readability.
     * @param {string} isoDate - Date string.
     * @returns {string}
     */
    static date(isoDate) {
        if (!isoDate || !isoDate.includes('-')) return isoDate || '';
        const [y, m, d] = isoDate.split('-');
        return `${d}/${m}/${y}`;
    }

    /**
     * Map internal account types to Vietnamese labels.
     * @param {string} type - Account type key.
     * @returns {string}
     */
    static accountType(type) {
        const labels = {
            cash: 'Tiền mặt',
            bank: 'Ngân hàng',
            ewallet: 'Ví điện tử',
            credit: 'Thẻ tín dụng',
            savings: 'Tiết kiệm'
        };
        return labels[type] || 'Khác';
    }

    /**
     * Map internal transaction types to Vietnamese labels.
     * @param {string} type - Transaction type key.
     * @returns {string}
     */
    static txType(type) {
        const labels = {
            income: 'Thu nhập',
            expense: 'Chi tiêu',
            transfer: 'Chuyển khoản'
        };
        return labels[type] || type;
    }

    /**
     * Escape HTML entities to prevent XSS when rendering user-entered notes/names.
     * @param {string} text - Raw text.
     * @returns {string}
     */
    static escapeHtml(text) {
        return String(text || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /**
     * Standard list of personal finance categories.
     * @returns {{ income: string[], expense: string[] }}
     */
    static getCategories() {
        return {
            income: ['Lương', 'Thưởng / Freelance', 'Đầu tư', 'Bán đồ', 'Thu nhập khác'],
            expense: [
                'Ăn uống',
                'Nhà cửa',
                'Di chuyển',
                'Mua sắm',
                'Giải trí',
                'Sức khỏe',
                'Giáo dục',
                'Hóa đơn & Tiện ích',
                'Khác'
            ]
        };
    }
}
