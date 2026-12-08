/**
 * @file Transaction.js
 * @description Domain entity representing an income, expense, or transfer transaction.
 */

const BaseEntity = require('../../shared/BaseEntity');

class Transaction extends BaseEntity {
    /**
     * Create a Transaction entity.
     * @param {Object} data - Transaction properties.
     * @param {string} [data.type='expense'] - 'income' | 'expense' | 'transfer'.
     * @param {number} data.amount - Positive integer amount in VND.
     * @param {string} [data.category='Khác'] - Category label (e.g., 'Ăn uống', 'Lương').
     * @param {string} data.accountId - Source account ID.
     * @param {string} [data.toAccountId=''] - Destination account ID (for transfers).
     * @param {string} [data.date] - YYYY-MM-DD date string.
     * @param {string} [data.note=''] - Optional transaction description.
     */
    constructor(data = {}) {
        super(data);
        this.type = data.type || 'expense';
        this.amount = Math.abs(Math.round(Number(data.amount) || 0));
        this.category = String(data.category || 'Khác').trim();
        this.accountId = String(data.accountId || '').trim();
        this.toAccountId = String(data.toAccountId || '').trim();
        this.date = data.date || new Date().toISOString().slice(0, 10);
        this.note = String(data.note || '').trim();
    }
}

module.exports = Transaction;
