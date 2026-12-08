/**
 * @file BudgetRepository.js
 * @description Repository managing persistence for Budget entities in `data/budgets.json`.
 */

const path = require('path');
const BaseRepository = require('../../shared/BaseRepository');
const Budget = require('./Budget');

class BudgetRepository extends BaseRepository {
    /**
     * @param {string} [dataDir] - Optional custom data directory.
     */
    constructor(dataDir = path.join(process.cwd(), 'data')) {
        super(path.join(dataDir, 'budgets.json'), Budget);
    }
}

module.exports = BudgetRepository;
