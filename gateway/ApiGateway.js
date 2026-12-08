/**
 * @file ApiGateway.js
 * @description Central API Gateway and Microservice Orchestrator.
 * Starts all domain microservices on isolated local ports and routes `/api/*`
 * requests from the Electron Desktop UI to the appropriate microservice.
 */

const http = require('http');
const { URL } = require('url');

const AccountService = require('../services/account-service/AccountService');
const TransactionService = require('../services/transaction-service/TransactionService');
const BudgetService = require('../services/budget-service/BudgetService');
const GoalService = require('../services/goal-service/GoalService');
const AnalyticsService = require('../services/analytics-service/AnalyticsService');

class ApiGateway {
    /**
     * Initialize the API Gateway and instantiate all 5 domain microservices.
     * @param {Object} [options] - Gateway & service port overrides.
     * @param {number} [options.gatewayPort=4100] - Gateway listening port.
     * @param {string} [options.dataDir] - Optional data storage directory.
     */
    constructor(options = {}) {
        this.port = options.gatewayPort || 4100;
        const basePort = options.baseServicePort || 4101;
        const dataDir = options.dataDir;

        this.ports = {
            account: basePort,
            transaction: basePort + 1,
            budget: basePort + 2,
            goal: basePort + 3,
            analytics: basePort + 4
        };

        this.services = [
            new AccountService({ port: this.ports.account, dataDir }),
            new TransactionService({
                port: this.ports.transaction,
                accountServicePort: this.ports.account,
                dataDir
            }),
            new BudgetService({ port: this.ports.budget, dataDir }),
            new GoalService({ port: this.ports.goal, dataDir }),
            new AnalyticsService({
                port: this.ports.analytics,
                accountServicePort: this.ports.account,
                transactionServicePort: this.ports.transaction,
                budgetServicePort: this.ports.budget,
                goalServicePort: this.ports.goal
            })
        ];

        this.server = null;
    }

    /**
     * Resolve target microservice port based on the `/api/<domain>` prefix.
     * @param {string} pathname - Incoming URL pathname.
     * @returns {{ targetPort: number, targetPath: string }|null}
     * @private
     */
    _resolveTarget(pathname) {
        const prefixMap = [
            { prefix: '/api/accounts', port: this.ports.account, strip: '/api' },
            { prefix: '/api/transactions', port: this.ports.transaction, strip: '/api' },
            { prefix: '/api/budgets', port: this.ports.budget, strip: '/api' },
            { prefix: '/api/goals', port: this.ports.goal, strip: '/api' },
            { prefix: '/api/analytics', port: this.ports.analytics, strip: '/api' }
        ];

        for (const entry of prefixMap) {
            if (pathname.startsWith(entry.prefix)) {
                return {
                    targetPort: entry.port,
                    targetPath: pathname.slice(entry.strip.length)
                };
            }
        }
        return null;
    }

    /**
     * Proxy an incoming HTTP request to the target microservice.
     * @param {http.IncomingMessage} req - Client request.
     * @param {http.ServerResponse} res - Client response.
     * @private
     */
    _proxyRequest(req, res) {
        if (req.method === 'OPTIONS') {
            res.writeHead(204, {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers': 'Content-Type'
            });
            return res.end();
        }

        const parsedUrl = new URL(req.url, `http://127.0.0.1:${this.port}`);

        // Gateway health endpoint reporting all microservices
        if (parsedUrl.pathname === '/api/health') {
            res.writeHead(200, {
                'Content-Type': 'application/json; charset=utf-8',
                'Access-Control-Allow-Origin': '*'
            });
            return res.end(
                JSON.stringify({
                    gateway: 'healthy',
                    port: this.port,
                    services: this.services.map((s) => ({ name: s.name, port: s.port }))
                })
            );
        }

        const target = this._resolveTarget(parsedUrl.pathname);
        if (!target) {
            res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
            return res.end(JSON.stringify({ error: `Unknown API route: ${parsedUrl.pathname}` }));
        }

        const proxyReq = http.request(
            {
                hostname: '127.0.0.1',
                port: target.targetPort,
                path: `${target.targetPath}${parsedUrl.search}`,
                method: req.method,
                headers: {
                    ...req.headers,
                    host: `127.0.0.1:${target.targetPort}`
                }
            },
            (proxyRes) => {
                res.writeHead(proxyRes.statusCode, {
                    ...proxyRes.headers,
                    'Access-Control-Allow-Origin': '*'
                });
                proxyRes.pipe(res, { end: true });
            }
        );

        proxyReq.on('error', (err) => {
            res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ error: `Microservice unavailable: ${err.message}` }));
        });

        req.pipe(proxyReq, { end: true });
    }

    /**
     * Boot all microservices first, then start the API Gateway server.
     * @returns {Promise<void>}
     */
    async start() {
        await Promise.all(this.services.map((service) => service.start()));

        await new Promise((resolve, reject) => {
            this.server = http.createServer((req, res) => this._proxyRequest(req, res));
            this.server.on('error', reject);
            this.server.listen(this.port, '127.0.0.1', resolve);
        });
    }

    /**
     * Gracefully shut down the API Gateway and all microservices.
     * @returns {Promise<void>}
     */
    async stop() {
        await new Promise((resolve) => {
            if (!this.server) return resolve();
            this.server.close(() => resolve());
        });
        await Promise.all(this.services.map((service) => service.stop()));
    }
}

module.exports = ApiGateway;
