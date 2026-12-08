/**
 * @file AccountRepository.js
 * @description Repository managing persistence for Account entities in `data/accounts.json`.
 */

const path = require('path');
const BaseRepository = require('../../shared/BaseRepository');
const Account = require('./Account');

class AccountRepository extends BaseRepository {
    /**
     * @param {string} [dataDir] - Optional custom data directory (useful for isolated tests).
     */
    constructor(dataDir = path.join(process.cwd(), 'data')) {
        super(path.join(dataDir, 'accounts.json'), Account);
    }
}

module.exports = AccountRepository;
