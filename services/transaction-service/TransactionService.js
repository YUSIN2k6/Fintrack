/**
 * @file TransactionService.js
 * @description Transaction Microservice handling income, expense, and transfer records.
 * Automatically synchronizes account balances by calling AccountService over HTTP.
 * Runs on local HTTP port 4102 by default.
 */

const BaseService = require('../../shared/BaseService');
const ServiceClient = require('../../shared/ServiceClient');
const TransactionRepository = require('./TransactionRepository');

class TransactionService extends BaseService {
    /**
     * @param {Object} [options] - Service configuration.
     * @param {number} [options.port=4102] - Port to listen on.
     * @param {number} [options.accountServicePort=4101] - Port of AccountService.
     * @param {string} [options.dataDir] - Custom data directory.
     */
    constructor(options = {}) {
        super('transaction-service', options.port || 4102);
        this.repository = new TransactionRepository(options.dataDir);
        const accPort = options.accountServicePort || 4101;
        this.accountClient = new ServiceClient(`http://127.0.0.1:${accPort}`);
        this._registerRoutes();
    }

    /**
     * Safely adjust a single account's balance, ignoring 404 if the account was already deleted.
     * @param {string} accountId - Target account ID.
     * @param {number} delta - Signed amount in VND.
     * @param {boolean} [ignoreMissing=false] - Ignore 404 when reverting deleted/missing accounts.
     * @private
     */
    async _safeAdjust(accountId, delta, ignoreMissing = false) {
        try {
            await this.accountClient.post(`/accounts/${accountId}/adjust`, { delta });
        } catch (err) {
            if (ignoreMissing && err.statusCode === 404) {
                return;
            }
            throw err;
        }
    }

    /**
     * Compute and apply the balance effect of a transaction on the AccountService.
     * @param {Object} tx - Transaction record.
     * @param {number} multiplier - Use +1 to apply, -1 to revert.
     * @param {boolean} [ignoreMissing=false] - Ignore 404 if account was deleted.
     * @private
     */
    async _syncAccountBalance(tx, multiplier = 1, ignoreMissing = false) {
        if (!tx.accountId || !tx.amount) return;

        if (tx.type === 'income') {
            await this._safeAdjust(tx.accountId, tx.amount * multiplier, ignoreMissing);
        } else if (tx.type === 'expense') {
            await this._safeAdjust(tx.accountId, -tx.amount * multiplier, ignoreMissing);
        } else if (tx.type === 'transfer' && tx.toAccountId) {
            await this._safeAdjust(tx.accountId, -tx.amount * multiplier, ignoreMissing);
            await this._safeAdjust(tx.toAccountId, tx.amount * multiplier, ignoreMissing);
        }
    }

    /**
     * Register all RESTful routes for TransactionService.
     * @private
     */
    _registerRoutes() {
        // List transactions with optional filtering by type, category, month, accountId, or search text
        this.registerRoute('GET', '/transactions', async ({ query }) => {
            let items = this.repository.findAll();

            if (query.type && query.type !== 'all') {
                items = items.filter((tx) => tx.type === query.type);
            }
            if (query.category && query.category !== 'all') {
                items = items.filter((tx) => tx.category === query.category);
            }
            if (query.accountId && query.accountId !== 'all') {
                items = items.filter(
                    (tx) => tx.accountId === query.accountId || tx.toAccountId === query.accountId
                );
            }
            if (query.month) {
                items = items.filter((tx) => tx.date.startsWith(query.month));
            }
            if (query.q) {
                const keyword = query.q.toLowerCase();
                items = items.filter(
                    (tx) =>
                        tx.note.toLowerCase().includes(keyword) ||
                        tx.category.toLowerCase().includes(keyword)
                );
            }

            // Sort newest first
            items.sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));

            return { status: 200, body: { transactions: items } };
        });

        // Create a new transaction and update account balance
        this.registerRoute('POST', '/transactions', async ({ body }) => {
            const amount = Math.round(Number(body.amount) || 0);
            if (amount <= 0) {
                return { status: 400, body: { error: 'Số tiền phải lớn hơn 0 VND' } };
            }
            if (!body.accountId) {
                return { status: 400, body: { error: 'Vui lòng chọn tài khoản/ví' } };
            }

            const tx = this.repository.create({ ...body, amount });
            await this._syncAccountBalance(tx, 1);

            return { status: 201, body: { transaction: tx } };
        });

        // Update a transaction (revert old balance effect, then apply new effect)
        this.registerRoute('PUT', '/transactions/:id', async ({ params, body }) => {
            const existing = this.repository.findById(params.id);
            if (!existing) {
                return { status: 404, body: { error: 'Không tìm thấy giao dịch' } };
            }

            await this._syncAccountBalance(existing, -1, true);
            const updated = this.repository.update(params.id, {
                ...body,
                amount: body.amount !== undefined ? Math.abs(Math.round(Number(body.amount))) : existing.amount
            });
            await this._syncAccountBalance(updated, 1, false);

            return { status: 200, body: { transaction: updated } };
        });

        // Delete a transaction and revert its balance impact (succeeds even if wallet was deleted)
        this.registerRoute('DELETE', '/transactions/:id', async ({ params }) => {
            const existing = this.repository.findById(params.id);
            if (!existing) {
                return { status: 404, body: { error: 'Không tìm thấy giao dịch' } };
            }

            await this._syncAccountBalance(existing, -1, true);
            this.repository.delete(params.id);

            return { status: 200, body: { deleted: true } };
        });
    }
}

module.exports = TransactionService;
