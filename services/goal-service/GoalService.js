/**
 * @file GoalService.js
 * @description Savings Goal Microservice handling creation, tracking, and deposits.
 * Runs on local HTTP port 4104 by default.
 */

const BaseService = require('../../shared/BaseService');
const GoalRepository = require('./GoalRepository');

class GoalService extends BaseService {
    /**
     * @param {Object} [options] - Service configuration.
     * @param {number} [options.port=4104] - Port to listen on.
     * @param {string} [options.dataDir] - Custom data directory.
     */
    constructor(options = {}) {
        super('goal-service', options.port || 4104);
        this.repository = new GoalRepository(options.dataDir);
        this._registerRoutes();
    }

    /**
     * Register all RESTful endpoints for GoalService.
     * @private
     */
    _registerRoutes() {
        // List all savings goals
        this.registerRoute('GET', '/goals', async () => {
            const goals = this.repository.findAll();
            return { status: 200, body: { goals } };
        });

        // Create a new savings goal
        this.registerRoute('POST', '/goals', async ({ body }) => {
            const targetAmount = Math.round(Number(body.targetAmount) || 0);
            if (!body.name || targetAmount <= 0) {
                return { status: 400, body: { error: 'Tên mục tiêu và số tiền đích (> 0 VND) là bắt buộc' } };
            }
            const goal = this.repository.create({ ...body, targetAmount });
            return { status: 201, body: { goal } };
        });

        // Deposit money into a savings goal
        this.registerRoute('POST', '/goals/:id/deposit', async ({ params, body }) => {
            const goal = this.repository.findById(params.id);
            if (!goal) {
                return { status: 404, body: { error: 'Không tìm thấy mục tiêu' } };
            }
            const amount = Math.round(Number(body.amount) || 0);
            if (amount <= 0) {
                return { status: 400, body: { error: 'Số tiền nạp phải lớn hơn 0 VND' } };
            }
            goal.deposit(amount);
            const updated = this.repository.update(params.id, { currentAmount: goal.currentAmount });
            return { status: 200, body: { goal: updated } };
        });

        // Update a goal
        this.registerRoute('PUT', '/goals/:id', async ({ params, body }) => {
            const updated = this.repository.update(params.id, body);
            if (!updated) {
                return { status: 404, body: { error: 'Không tìm thấy mục tiêu' } };
            }
            return { status: 200, body: { goal: updated } };
        });

        // Delete a goal
        this.registerRoute('DELETE', '/goals/:id', async ({ params }) => {
            const deleted = this.repository.delete(params.id);
            if (!deleted) {
                return { status: 404, body: { error: 'Không tìm thấy mục tiêu' } };
            }
            return { status: 200, body: { deleted: true } };
        });
    }
}

module.exports = GoalService;
