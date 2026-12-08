/**
 * @file TransactionRepository.js
 * @description Repository managing persistence for Transaction entities in `data/transactions.json`.
 */

const path = require('path');
const BaseRepository = require('../../shared/BaseRepository');
const Transaction = require('./Transaction');

class TransactionRepository extends BaseRepository {
    /**
     * @param {string} [dataDir] - Optional custom data directory.
     */
    constructor(dataDir = path.join(process.cwd(), 'data')) {
        super(path.join(dataDir, 'transactions.json'), Transaction);
    }
}

module.exports = TransactionRepository;
