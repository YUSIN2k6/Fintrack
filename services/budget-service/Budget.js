/**
 * @file Budget.js
 * @description Domain entity representing a monthly spending limit for a category.
 */

const BaseEntity = require('../../shared/BaseEntity');

class Budget extends BaseEntity {
    /**
     * Create a Budget entity.
     * @param {Object} data - Budget properties.
     * @param {string} data.category - Expense category name (e.g., 'Ăn uống').
     * @param {number} data.limitAmount - Monthly spending cap in VND.
     * @param {string} [data.month] - Target month in YYYY-MM format.
     */
    constructor(data = {}) {
        super(data);
        this.category = String(data.category || 'Khác').trim();
        this.limitAmount = Math.abs(Math.round(Number(data.limitAmount) || 0));
        this.month = data.month || new Date().toISOString().slice(0, 7);
    }
}

module.exports = Budget;
