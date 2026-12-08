/**
 * @file microservices.test.js
 * @description Automated integration tests for CurrencyFormatter, ApiGateway,
 * and all 5 OOP Microservices (Account, Transaction, Budget, Goal, Analytics).
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const os = require('os');

const CurrencyFormatter = require('../shared/CurrencyFormatter');
const ServiceClient = require('../shared/ServiceClient');
const ApiGateway = require('../gateway/ApiGateway');

async function runTests() {
    const tempDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'life-finance-test-'));
    const gateway = new ApiGateway({
        gatewayPort: 4200,
        baseServicePort: 4201,
        dataDir: tempDataDir
    });
    const client = new ServiceClient('http://127.0.0.1:4200');

    try {
        console.log('1. Testing CurrencyFormatter (1.000.000 VND format)...');
        assert.strictEqual(CurrencyFormatter.format(1000000), '1.000.000 VND');
        assert.strictEqual(CurrencyFormatter.format(-250000), '-250.000 VND');
        assert.strictEqual(CurrencyFormatter.parse('1.000.000 VND'), 1000000);

        console.log('2. Starting ApiGateway and 5 Microservices...');
        await gateway.start();

        const health = await client.get('/api/health');
        assert.strictEqual(health.gateway, 'healthy');
        assert.strictEqual(health.services.length, 5);

        console.log('3. Testing AccountService & TransactionService balance sync...');
        const accRes = await client.post('/api/accounts', {
            name: 'Ví Test',
            type: 'cash',
            balance: 1000000
        });
        const accountId = accRes.account.id;
        assert.strictEqual(accRes.account.balance, 1000000);

        const txRes = await client.post('/api/transactions', {
            type: 'expense',
            amount: 250000,
            category: 'Ăn uống',
            accountId,
            date: new Date().toISOString().slice(0, 10),
            note: 'Bữa trưa'
        });
        const afterExpense = await client.get(`/api/accounts/${accountId}`);
        assert.strictEqual(afterExpense.account.balance, 750000);

        await client.request('DELETE', `/api/transactions/${txRes.transaction.id}`);
        const afterDelete = await client.get(`/api/accounts/${accountId}`);
        assert.strictEqual(afterDelete.account.balance, 1000000);

        // Regression test: deleting a transaction after its wallet was deleted must succeed
        const orphanTx = await client.post('/api/transactions', {
            type: 'expense',
            amount: 20000,
            category: 'Ăn uống',
            accountId,
            date: new Date().toISOString().slice(0, 10),
            note: 'Giao dịch ví sắp xóa'
        });
        await client.request('DELETE', `/api/accounts/${accountId}`);
        const orphanDel = await client.request('DELETE', `/api/transactions/${orphanTx.transaction.id}`);
        assert.strictEqual(orphanDel.deleted, true);

        console.log('4. Testing BudgetService & GoalService...');
        const month = new Date().toISOString().slice(0, 7);
        const budgetRes = await client.post('/api/budgets', {
            category: 'Ăn uống',
            limitAmount: 5000000,
            month
        });
        assert.strictEqual(budgetRes.budget.limitAmount, 5000000);

        const goalRes = await client.post('/api/goals', {
            name: 'Quỹ Test',
            targetAmount: 10000000,
            currentAmount: 2000000
        });
        const depositRes = await client.post(`/api/goals/${goalRes.goal.id}/deposit`, {
            amount: 1500000
        });
        assert.strictEqual(depositRes.goal.currentAmount, 3500000);

        console.log('5. Testing AnalyticsService aggregation...');
        const dash = await client.get(`/api/analytics/dashboard?month=${month}`);
        assert.ok(dash.kpis && typeof dash.kpis.totalBalance === 'number');
        assert.ok(Array.isArray(dash.cashflowSeries) && dash.cashflowSeries.length === 6);

        console.log('ALL MICROSERVICE INTEGRATION TESTS PASSED!');
    } finally {
        await gateway.stop();
        fs.rmSync(tempDataDir, { recursive: true, force: true });
    }
}

runTests().catch((err) => {
    console.error('TEST FAILED:', err);
    process.exit(1);
});
