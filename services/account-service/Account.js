/**
 * @file Account.js
 * @description Domain entity representing a personal financial account or wallet
 * (e.g., Cash, Bank Account, E-Wallet, Credit Card, Savings).
 */

const BaseEntity = require('../../shared/BaseEntity');

class Account extends BaseEntity {
    /**
     * Create an Account entity.
     * @param {Object} data - Account properties.
     * @param {string} data.name - Display name of the account/wallet.
     * @param {string} [data.type='cash'] - Account type ('cash' | 'bank' | 'ewallet' | 'credit' | 'savings').
     * @param {number} [data.balance=0] - Current balance in VND.
     * @param {string} [data.color='#0F172A'] - Accent hex color for UI badge.
     * @param {string} [data.note=''] - Optional description.
     */
    constructor(data = {}) {
        super(data);
        this.name = String(data.name || 'Ví mới').trim();
        this.type = data.type || 'cash';
        this.balance = Math.round(Number(data.balance) || 0);
        this.currency = 'VND';
        this.color = data.color || '#0F172A';
        this.note = String(data.note || '').trim();
    }

    /**
     * Apply a signed delta to the account balance.
     * @param {number} delta - Positive to credit, negative to debit.
     */
    adjustBalance(delta) {
        this.balance = Math.round(this.balance + Number(delta || 0));
        this.touch();
    }
}

module.exports = Account;
