/**
 * @file AccountService.js
 * @description Account Microservice responsible for managing user wallets/accounts
 * and atomic balance adjustments. Runs on local HTTP port 4101 by default.
 */

const BaseService = require('../../shared/BaseService');
const AccountRepository = require('./AccountRepository');

class AccountService extends BaseService {
    /**
     * @param {Object} [options] - Service configuration.
     * @param {number} [options.port=4101] - Port to listen on.
     * @param {string} [options.dataDir] - Custom data directory.
     */
    constructor(options = {}) {
        super('account-service', options.port || 4101);
        this.repository = new AccountRepository(options.dataDir);
        this._registerRoutes();
    }

    /**
     * Register all RESTful endpoints for the Account Microservice.
     * @private
     */
    _registerRoutes() {
        // List all accounts and compute total net worth
        this.registerRoute('GET', '/accounts', async () => {
            const accounts = this.repository.findAll();
            const totalBalance = accounts.reduce((sum, acc) => sum + acc.balance, 0);
            return {
                status: 200,
                body: { accounts, totalBalance }
            };
        });

        // Retrieve a single account by ID
        this.registerRoute('GET', '/accounts/:id', async ({ params }) => {
            const account = this.repository.findById(params.id);
            if (!account) {
                return { status: 404, body: { error: 'Không tìm thấy tài khoản' } };
            }
            return { status: 200, body: { account } };
        });

        // Create a new account/wallet
        this.registerRoute('POST', '/accounts', async ({ body }) => {
            if (!body.name || !String(body.name).trim()) {
                return { status: 400, body: { error: 'Tên tài khoản không được để trống' } };
            }
            const account = this.repository.create(body);
            return { status: 201, body: { account } };
        });

        // Update account metadata or balance
        this.registerRoute('PUT', '/accounts/:id', async ({ params, body }) => {
            const updated = this.repository.update(params.id, body);
            if (!updated) {
                return { status: 404, body: { error: 'Không tìm thấy tài khoản' } };
            }
            return { status: 200, body: { account: updated } };
        });

        // Adjust account balance by a signed delta (called by TransactionService / GoalService)
        this.registerRoute('POST', '/accounts/:id/adjust', async ({ params, body }) => {
            const account = this.repository.findById(params.id);
            if (!account) {
                return { status: 404, body: { error: 'Không tìm thấy tài khoản' } };
            }
            const delta = Number(body.delta || 0);
            account.adjustBalance(delta);
            const updated = this.repository.update(params.id, { balance: account.balance });
            return { status: 200, body: { account: updated } };
        });

        // Delete an account
        this.registerRoute('DELETE', '/accounts/:id', async ({ params }) => {
            const deleted = this.repository.delete(params.id);
            if (!deleted) {
                return { status: 404, body: { error: 'Không tìm thấy tài khoản' } };
            }
            return { status: 200, body: { deleted: true } };
        });
    }
}

module.exports = AccountService;
