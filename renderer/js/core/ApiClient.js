/**
 * @file ApiClient.js
 * @description OOP HTTP client communicating with the local Microservice API Gateway.
 */

class ApiClient {
    /**
     * @param {string} [baseUrl] - Gateway base URL.
     */
    constructor(baseUrl) {
        this.baseUrl =
            baseUrl ||
            (window.desktopApi && window.desktopApi.apiBaseUrl) ||
            'http://127.0.0.1:4100/api';
    }

    /**
     * Execute an HTTP JSON request against the API Gateway.
     * @param {string} method - HTTP method.
     * @param {string} endpoint - Path relative to `/api` (e.g. '/accounts').
     * @param {Object|null} [body=null] - Optional request payload.
     * @returns {Promise<Object>}
     */
    async request(method, endpoint, body = null) {
        const options = {
            method,
            headers: { 'Content-Type': 'application/json' }
        };
        if (body !== null) {
            options.body = JSON.stringify(body);
        }

        const response = await fetch(`${this.baseUrl}${endpoint}`, options);
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.error || `Lỗi máy chủ (${response.status})`);
        }
        return data;
    }

    // --- Health ---
    getHealth() { return this.request('GET', '/health'); }

    // --- Analytics ---
    getDashboard(month) { return this.request('GET', `/analytics/dashboard?month=${encodeURIComponent(month)}`); }

    // --- Accounts ---
    getAccounts() { return this.request('GET', '/accounts'); }
    createAccount(payload) { return this.request('POST', '/accounts', payload); }
    updateAccount(id, payload) { return this.request('PUT', `/accounts/${id}`, payload); }
    deleteAccount(id) { return this.request('DELETE', `/accounts/${id}`); }

    // --- Transactions ---
    getTransactions(params = {}) {
        const qs = new URLSearchParams(params).toString();
        return this.request('GET', `/transactions${qs ? '?' + qs : ''}`);
    }
    createTransaction(payload) { return this.request('POST', '/transactions', payload); }
    updateTransaction(id, payload) { return this.request('PUT', `/transactions/${id}`, payload); }
    deleteTransaction(id) { return this.request('DELETE', `/transactions/${id}`); }

    // --- Budgets ---
    getBudgets(month) { return this.request('GET', `/budgets?month=${encodeURIComponent(month)}`); }
    saveBudget(payload) { return this.request('POST', '/budgets', payload); }
    deleteBudget(id) { return this.request('DELETE', `/budgets/${id}`); }

    // --- Goals ---
    getGoals() { return this.request('GET', '/goals'); }
    createGoal(payload) { return this.request('POST', '/goals', payload); }
    depositGoal(id, amount) { return this.request('POST', `/goals/${id}/deposit`, { amount }); }
    deleteGoal(id) { return this.request('DELETE', `/goals/${id}`); }
}
