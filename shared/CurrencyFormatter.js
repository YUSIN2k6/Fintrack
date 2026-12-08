/**
 * @file CurrencyFormatter.js
 * @description Object-oriented utility for formatting and parsing Vietnamese Dong (VND)
 * in the exact format requested: "1.000.000 VND".
 */

class CurrencyFormatter {
    /**
     * Format a numeric amount into VND string with dot thousand separators.
     * Example: 1000000 -> "1.000.000 VND"
     * @param {number} amount - Monetary value in VND.
     * @param {boolean} [includeUnit=true] - Whether to append " VND".
     * @returns {string} Formatted currency string.
     */
    static format(amount, includeUnit = true) {
        const numeric = Math.round(Number(amount) || 0);
        const sign = numeric < 0 ? '-' : '';
        const absFormatted = Math.abs(numeric)
            .toString()
            .replace(/\B(?=(\d{3})+(?!\d))/g, '.');

        return includeUnit ? `${sign}${absFormatted} VND` : `${sign}${absFormatted}`;
    }

    /**
     * Parse a formatted VND string or numeric input back into an integer number.
     * @param {string|number} value - Input such as "1.000.000 VND" or "1000000".
     * @returns {number} Integer amount in VND.
     */
    static parse(value) {
        if (typeof value === 'number') {
            return Math.round(value);
        }
        const cleaned = String(value || '')
            .replace(/VND/gi, '')
            .replace(/\./g, '')
            .replace(/,/g, '')
            .trim();
        const parsed = Number(cleaned);
        return Number.isFinite(parsed) ? Math.round(parsed) : 0;
    }
}

module.exports = CurrencyFormatter;
