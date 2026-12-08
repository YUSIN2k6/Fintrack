/**
 * @file BaseRepository.js
 * @description High-performance Object-Oriented Repository for persisting microservice entities.
 * Uses an in-memory cache + O(1) ID index Map, compact single-line JSON storage,
 * and debounced async disk writes to eliminate UI lag.
 */

const fs = require('fs');
const path = require('path');

class BaseRepository {
    /**
     * Create a repository instance bound to a specific JSON file and Entity class.
     * @param {string} dataFilePath - Absolute path to the JSON storage file.
     * @param {Function} EntityClass - Constructor of the domain entity (extends BaseEntity).
     */
    constructor(dataFilePath, EntityClass) {
        this.dataFilePath = dataFilePath;
        this.EntityClass = EntityClass;
        this._cache = null;
        this._indexMap = new Map();
        this._flushTimer = null;
        this._isDirty = false;

        this._ensureStorageExists();
        this._loadCache();
    }

    /**
     * Ensure the parent directory and compact JSON file exist before any read/write operation.
     * @private
     */
    _ensureStorageExists() {
        const dir = path.dirname(this.dataFilePath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }
        if (!fs.existsSync(this.dataFilePath)) {
            fs.writeFileSync(this.dataFilePath, '[]', 'utf8');
        }
    }

    /**
     * Load records from disk once into RAM cache and build O(1) ID lookup Map.
     * Supports both legacy multi-line JSON and compact single-line JSON (with or without BOM).
     * @private
     */
    _loadCache() {
        const raw = fs.readFileSync(this.dataFilePath, 'utf8').replace(/^\uFEFF/, '').trim();
        const records = JSON.parse(raw || '[]');
        this._cache = records.map((item) => new this.EntityClass(item));
        this._rebuildIndex();
    }

    /**
     * Rebuild the O(1) ID lookup Map from the in-memory cache.
     * @private
     */
    _rebuildIndex() {
        this._indexMap.clear();
        for (const entity of this._cache) {
            this._indexMap.set(entity.id, entity);
        }
    }

    /**
     * Serialize all cached entities into compact single-line JSON (no indentation/whitespace).
     * @returns {string} Compact 1-line JSON string.
     * @private
     */
    _serializeCompact() {
        const plain = this._cache.map((item) =>
            typeof item.toJSON === 'function' ? item.toJSON() : item
        );
        return JSON.stringify(plain);
    }

    /**
     * Schedule a non-blocking debounced async disk write to avoid blocking the event loop.
     * @private
     */
    _scheduleFlush() {
        this._isDirty = true;
        if (this._flushTimer) {
            clearTimeout(this._flushTimer);
        }
        this._flushTimer = setTimeout(() => {
            this._flushTimer = null;
            if (!this._isDirty) return;
            this._isDirty = false;
            const payload = this._serializeCompact();
            fs.promises.writeFile(this.dataFilePath, payload, 'utf8').catch((err) => {
                console.error(`Async flush error (${this.dataFilePath}):`, err);
            });
        }, 60);
    }

    /**
     * Immediately flush any pending in-memory changes to disk as compact 1-line JSON.
     * Called during graceful service shutdown to guarantee zero data loss.
     */
    flushSync() {
        if (this._flushTimer) {
            clearTimeout(this._flushTimer);
            this._flushTimer = null;
        }
        if (this._isDirty) {
            this._isDirty = false;
            fs.writeFileSync(this.dataFilePath, this._serializeCompact(), 'utf8');
        }
    }

    /**
     * Return all entities from RAM cache (O(1) disk I/O).
     * @returns {Array<Object>} Shallow copy of cached Entity instances.
     */
    findAll() {
        return [...this._cache];
    }

    /**
     * Find a single entity by its unique ID in O(1) time.
     * @param {string} id - Entity UUID.
     * @returns {Object|null} The matching entity or null if not found.
     */
    findById(id) {
        return this._indexMap.get(id) || null;
    }

    /**
     * Insert a new entity into RAM cache and schedule compact 1-line JSON persistence.
     * @param {Object} data - Plain data or Entity instance.
     * @returns {Object} Newly created Entity instance.
     */
    create(data) {
        const entity = data instanceof this.EntityClass ? data : new this.EntityClass(data);
        this._cache.push(entity);
        this._indexMap.set(entity.id, entity);
        this._scheduleFlush();
        return entity;
    }

    /**
     * Update an existing entity by ID in O(1) lookup time.
     * @param {string} id - Entity UUID.
     * @param {Object} patch - Fields to update.
     * @returns {Object|null} Updated Entity instance, or null if not found.
     */
    update(id, patch) {
        const existing = this._indexMap.get(id);
        if (!existing) {
            return null;
        }

        const current = existing.toJSON();
        const updated = new this.EntityClass({
            ...current,
            ...patch,
            id: current.id,
            createdAt: current.createdAt
        });
        updated.touch();

        const index = this._cache.indexOf(existing);
        if (index !== -1) {
            this._cache[index] = updated;
        }
        this._indexMap.set(id, updated);
        this._scheduleFlush();
        return updated;
    }

    /**
     * Delete an entity by ID.
     * @param {string} id - Entity UUID.
     * @returns {boolean} True if an item was removed, false otherwise.
     */
    delete(id) {
        const existing = this._indexMap.get(id);
        if (!existing) {
            return false;
        }
        this._indexMap.delete(id);
        this._cache = this._cache.filter((item) => item.id !== id);
        this._scheduleFlush();
        return true;
    }

    /**
     * Seed initial sample data only when the storage is empty.
     * @param {Array<Object>} seedItems - Initial records to populate.
     */
    seedIfEmpty(seedItems = []) {
        if (this._cache.length === 0 && seedItems.length > 0) {
            this._cache = seedItems.map((item) => new this.EntityClass(item));
            this._rebuildIndex();
            this._isDirty = true;
            this.flushSync();
        }
    }
}

module.exports = BaseRepository;
