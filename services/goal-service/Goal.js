/**
 * @file Goal.js
 * @description Domain entity representing a personal savings goal.
 */

const BaseEntity = require('../../shared/BaseEntity');

class Goal extends BaseEntity {
    /**
     * Create a Goal entity.
     * @param {Object} data - Goal properties.
     * @param {string} data.name - Goal title (e.g., 'Quỹ khẩn cấp').
     * @param {number} data.targetAmount - Target amount in VND.
     * @param {number} [data.currentAmount=0] - Saved amount so far in VND.
     * @param {string} [data.deadline=''] - Target date (YYYY-MM-DD).
     * @param {string} [data.note=''] - Optional motivation or details.
     */
    constructor(data = {}) {
        super(data);
        this.name = String(data.name || 'Mục tiêu mới').trim();
        this.targetAmount = Math.abs(Math.round(Number(data.targetAmount) || 0));
        this.currentAmount = Math.max(0, Math.round(Number(data.currentAmount) || 0));
        this.deadline = data.deadline || '';
        this.note = String(data.note || '').trim();
    }

    /**
     * Add a deposit toward this savings goal.
     * @param {number} amount - Positive VND amount to deposit.
     */
    deposit(amount) {
        const value = Math.max(0, Math.round(Number(amount) || 0));
        this.currentAmount += value;
        this.touch();
    }
}

module.exports = Goal;
