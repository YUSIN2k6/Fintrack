/**
 * @file GoalRepository.js
 * @description Repository managing persistence for Goal entities in `data/goals.json`.
 */

const path = require('path');
const BaseRepository = require('../../shared/BaseRepository');
const Goal = require('./Goal');

class GoalRepository extends BaseRepository {
    /**
     * @param {string} [dataDir] - Optional custom data directory.
     */
    constructor(dataDir = path.join(process.cwd(), 'data')) {
        super(path.join(dataDir, 'goals.json'), Goal);
    }
}

module.exports = GoalRepository;
