/**
 * @file ServiceClient.js
 * @description Lightweight OOP HTTP client used for inter-microservice communication
 * (e.g., TransactionService updating AccountService, AnalyticsService aggregating data).
 */

const http = require('http');

class ServiceClient {
    /**
     * Create a client bound to a target microservice base URL.
     * @param {string} baseUrl - e.g. 'http://127.0.0.1:4101'
     */
    constructor(baseUrl) {
        this.baseUrl = baseUrl.replace(/\/+$/, '');
    }

    /**
     * Perform an HTTP JSON request to the target microservice.
     * @param {string} method - HTTP method (GET, POST, PUT, DELETE).
     * @param {string} path - Endpoint path (e.g., '/accounts').
     * @param {Object|null} [payload=null] - Optional JSON body.
     * @returns {Promise<Object>} Parsed JSON response.
     */
    request(method, path, payload = null) {
        return new Promise((resolve, reject) => {
            const url = new URL(`${this.baseUrl}${path}`);
            const bodyString = payload ? JSON.stringify(payload) : null;

            const options = {
                hostname: url.hostname,
                port: url.port,
                path: `${url.pathname}${url.search}`,
                method: method.toUpperCase(),
                headers: {
                    'Content-Type': 'application/json; charset=utf-8'
                }
            };

            if (bodyString) {
                options.headers['Content-Length'] = Buffer.byteLength(bodyString);
            }

            const req = http.request(options, (res) => {
                let raw = '';
                res.on('data', (chunk) => {
                    raw += chunk;
                });
                res.on('end', () => {
                    try {
                        const parsed = raw ? JSON.parse(raw) : {};
                        if (res.statusCode >= 400) {
                            const err = new Error(parsed.error || `HTTP ${res.statusCode}`);
                            err.statusCode = res.statusCode;
                            return reject(err);
                        }
                        resolve(parsed);
                    } catch (e) {
                        reject(new Error(`Invalid JSON from ${this.baseUrl}${path}`));
                    }
                });
            });

            req.on('error', reject);
            if (bodyString) {
                req.write(bodyString);
            }
            req.end();
        });
    }

    /** Convenience GET wrapper */
    get(path) {
        return this.request('GET', path);
    }

    /** Convenience POST wrapper */
    post(path, payload) {
        return this.request('POST', path, payload);
    }
}

module.exports = ServiceClient;
