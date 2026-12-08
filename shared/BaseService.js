/**
 * @file BaseService.js
 * @description Base HTTP Microservice class using Node.js native `http` module.
 * Provides clean OOP route registration, JSON request/response handling, and lifecycle control.
 */

const http = require('http');
const { URL } = require('url');

class BaseService {
    /**
     * Initialize a microservice instance.
     * @param {string} name - Human-readable microservice name (e.g., 'account-service').
     * @param {number} port - Local TCP port to bind this microservice.
     */
    constructor(name, port) {
        this.name = name;
        this.port = port;
        this.routes = [];
        this.server = null;

        // Register a standard health-check endpoint on every microservice
        this.registerRoute('GET', '/health', async () => ({
            status: 200,
            body: { service: this.name, status: 'healthy', port: this.port }
        }));
    }

    /**
     * Register an HTTP route handler for this microservice.
     * Supports path parameters like `/accounts/:id`.
     * @param {string} method - HTTP method (GET, POST, PUT, DELETE).
     * @param {string} pattern - Route path pattern.
     * @param {Function} handler - Async function receiving ({ params, query, body }).
     */
    registerRoute(method, pattern, handler) {
        const paramNames = [];
        const regexPath = pattern.replace(/:([a-zA-Z0-9_]+)/g, (_, key) => {
            paramNames.push(key);
            return '([^/]+)';
        });
        const regex = new RegExp(`^${regexPath}$`);

        this.routes.push({
            method: method.toUpperCase(),
            pattern,
            regex,
            paramNames,
            handler
        });
    }

    /**
     * Parse incoming JSON request body safely.
     * @param {http.IncomingMessage} req - HTTP request stream.
     * @returns {Promise<Object>} Parsed JSON object.
     * @private
     */
    _parseBody(req) {
        return new Promise((resolve, reject) => {
            let raw = '';
            req.on('data', (chunk) => {
                raw += chunk;
            });
            req.on('end', () => {
                if (!raw.trim()) {
                    return resolve({});
                }
                try {
                    resolve(JSON.parse(raw));
                } catch (err) {
                    reject(new Error('Invalid JSON payload'));
                }
            });
            req.on('error', reject);
        });
    }

    /**
     * Send a standardized JSON HTTP response.
     * @param {http.ServerResponse} res - HTTP response object.
     * @param {number} statusCode - HTTP status code.
     * @param {Object} payload - JSON response body.
     * @private
     */
    _sendJson(res, statusCode, payload) {
        res.writeHead(statusCode, {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
        });
        res.end(JSON.stringify(payload));
    }

    /**
     * Dispatch an incoming HTTP request to the matching registered route.
     * @param {http.IncomingMessage} req - Incoming request.
     * @param {http.ServerResponse} res - Outgoing response.
     * @private
     */
    async _handleRequest(req, res) {
        if (req.method === 'OPTIONS') {
            return this._sendJson(res, 204, {});
        }

        const parsedUrl = new URL(req.url, `http://127.0.0.1:${this.port}`);
        const pathname = parsedUrl.pathname;
        const query = Object.fromEntries(parsedUrl.searchParams.entries());

        for (const route of this.routes) {
            if (route.method !== req.method) {
                continue;
            }
            const match = pathname.match(route.regex);
            if (!match) {
                continue;
            }

            const params = {};
            route.paramNames.forEach((name, idx) => {
                params[name] = decodeURIComponent(match[idx + 1]);
            });

            try {
                const body = ['POST', 'PUT', 'PATCH'].includes(req.method)
                    ? await this._parseBody(req)
                    : {};
                const result = await route.handler({ params, query, body });
                return this._sendJson(res, result.status || 200, result.body);
            } catch (error) {
                const status = error.statusCode || 400;
                return this._sendJson(res, status, {
                    error: error.message || 'Internal service error',
                    service: this.name
                });
            }
        }

        return this._sendJson(res, 404, {
            error: `Route not found: ${req.method} ${pathname}`,
            service: this.name
        });
    }

    /**
     * Start the microservice HTTP server on localhost.
     * @returns {Promise<void>}
     */
    start() {
        return new Promise((resolve, reject) => {
            this.server = http.createServer((req, res) => this._handleRequest(req, res));
            this.server.on('error', reject);
            this.server.listen(this.port, '127.0.0.1', () => {
                resolve();
            });
        });
    }

    /**
     * Gracefully shut down the microservice HTTP server and flush any pending repository data.
     * @returns {Promise<void>}
     */
    stop() {
        if (this.repository && typeof this.repository.flushSync === 'function') {
            this.repository.flushSync();
        }
        return new Promise((resolve) => {
            if (!this.server) {
                return resolve();
            }
            this.server.close(() => resolve());
        });
    }
}

module.exports = BaseService;
