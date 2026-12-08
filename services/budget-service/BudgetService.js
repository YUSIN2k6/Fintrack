/**
 * @file BudgetService.js
 * @description Budget Microservice managing monthly spending limits per category.
 * Runs on local HTTP port 4103 by default.
 */

const BaseService = require('../../shared/BaseService');
const BudgetRepository = require('./BudgetRepository');

class BudgetService extends BaseService {
    /**
     * @param {Object} [options] - Service configuration.
     * @param {number} [options.port=4103] - Port to listen on.
     * @param {string} [options.dataDir] - Custom data directory.
     */
    constructor(options = {}) {
        super('budget-service', options.port || 4103);
        this.repository = new BudgetRepository(options.dataDir);
        this._registerRoutes();
    }

    /**
     * Register all RESTful endpoints for BudgetService.
     * @private
     */
    _registerRoutes() {
        // List budgets, optionally filtered by month (YYYY-MM)
        this.registerRoute('GET', '/budgets', async ({ query }) => {
            let budgets = this.repository.findAll();
            if (query.month) {
                budgets = budgets.filter((b) => b.month === query.month);
            }
            return { status: 200, body: { budgets } };
        });

        // Create or upsert a category budget for a specific month
        this.registerRoute('POST', '/budgets', async ({ body }) => {
            const limitAmount = Math.round(Number(body.limitAmount) || 0);
            if (!body.category || limitAmount <= 0) {
                return { status: 400, body: { error: 'Danh mục và hạn mức (> 0 VND) là bắt buộc' } };
            }

            const month = body.month || new Date().toISOString().slice(0, 7);
            const existing = this.repository
                .findAll()
                .find((b) => b.category === body.category && b.month === month);

            if (existing) {
                const updated = this.repository.update(existing.id, { limitAmount });
                return { status: 200, body: { budget: updated } };
            }

            const created = this.repository.create({
                category: body.category,
                limitAmount,
                month
            });
            return { status: 201, body: { budget: created } };
        });

        // Update a budget by ID
        this.registerRoute('PUT', '/budgets/:id', async ({ params, body }) => {
            const updated = this.repository.update(params.id, body);
            if (!updated) {
                return { status: 404, body: { error: 'Không tìm thấy ngân sách' } };
            }
            return { status: 200, body: { budget: updated } };
        });

        // Delete a budget
        this.registerRoute('DELETE', '/budgets/:id', async ({ params }) => {
            const deleted = this.repository.delete(params.id);
            if (!deleted) {
                return { status: 404, body: { error: 'Không tìm thấy ngân sách' } };
            }
            return { status: 200, body: { deleted: true } };
        });
    }
}

module.exports = BudgetService;
