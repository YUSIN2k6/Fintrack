/**
 * @file BaseEntity.js
 * @description Base domain entity class providing common identity and timestamp fields
 * for all microservice domain models (Account, Transaction, Budget, Goal).
 */

const crypto = require('crypto');

class BaseEntity {
    /**
     * Initialize a domain entity with unique ID and audit timestamps.
     * @param {Object} data - Initial entity properties.
     * @param {string} [data.id] - Optional existing UUID; generated if omitted.
     * @param {string} [data.createdAt] - ISO creation timestamp.
     * @param {string} [data.updatedAt] - ISO last-updated timestamp.
     */
    constructor(data = {}) {
        const now = new Date().toISOString();
        this.id = data.id || crypto.randomUUID();
        this.createdAt = data.createdAt || now;
        this.updatedAt = data.updatedAt || now;
    }

    /**
     * Refresh the updatedAt timestamp whenever the entity is modified.
     */
    touch() {
        this.updatedAt = new Date().toISOString();
    }

    /**
     * Serialize the entity into a plain JSON-safe object.
     * Subclasses should override or extend this method if needed.
     * @returns {Object} Plain object representation.
     */
    toJSON() {
        return { ...this };
    }
}

module.exports = BaseEntity;
