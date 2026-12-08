/**
 * @file AnalyticsService.js
 * @description Analytics & Reporting Microservice. Aggregates data across AccountService,
 * TransactionService, BudgetService, and GoalService over HTTP to build Dashboard KPIs,
 * cashflow charts, category breakdowns, and budget utilization reports.
 * Runs on local HTTP port 4105 by default.
 */

const BaseService = require('../../shared/BaseService');
const ServiceClient = require('../../shared/ServiceClient');

class AnalyticsService extends BaseService {
    /**
     * @param {Object} [options] - Service configuration and peer service ports.
     */
    constructor(options = {}) {
        super('analytics-service', options.port || 4105);
        this.accountClient = new ServiceClient(`http://127.0.0.1:${options.accountServicePort || 4101}`);
        this.txClient = new ServiceClient(`http://127.0.0.1:${options.transactionServicePort || 4102}`);
        this.budgetClient = new ServiceClient(`http://127.0.0.1:${options.budgetServicePort || 4103}`);
        this.goalClient = new ServiceClient(`http://127.0.0.1:${options.goalServicePort || 4104}`);
        this._registerRoutes();
    }

    /**
     * Register analytics aggregation endpoints.
     * @private
     */
    _registerRoutes() {
        this.registerRoute('GET', '/analytics/dashboard', async ({ query }) => {
            const month = query.month || new Date().toISOString().slice(0, 7);

            // Fetch data in parallel from all domain microservices
            const [accRes, txRes, budgetRes, goalRes] = await Promise.all([
                this.accountClient.get('/accounts'),
                this.txClient.get('/transactions'),
                this.budgetClient.get(`/budgets?month=${encodeURIComponent(month)}`),
                this.goalClient.get('/goals')
            ]);

            const accounts = accRes.accounts || [];
            const allTransactions = txRes.transactions || [];
            const budgets = budgetRes.budgets || [];
            const goals = goalRes.goals || [];

            const totalBalance = accRes.totalBalance || 0;
            const monthlyTransactions = allTransactions.filter((tx) => tx.date.startsWith(month));

            // Compute monthly totals
            let monthlyIncome = 0;
            let monthlyExpense = 0;
            const expenseByCategory = {};

            for (const tx of monthlyTransactions) {
                if (tx.type === 'income') {
                    monthlyIncome += tx.amount;
                } else if (tx.type === 'expense') {
                    monthlyExpense += tx.amount;
                    expenseByCategory[tx.category] = (expenseByCategory[tx.category] || 0) + tx.amount;
                }
            }

            const monthlySavings = monthlyIncome - monthlyExpense;
            const savingsRate = monthlyIncome > 0 ? Math.round((monthlySavings / monthlyIncome) * 100) : 0;

            // Build category breakdown sorted by amount descending
            const categoryBreakdown = Object.entries(expenseByCategory)
                .map(([category, amount]) => ({
                    category,
                    amount,
                    percent: monthlyExpense > 0 ? Math.round((amount / monthlyExpense) * 100) : 0
                }))
                .sort((a, b) => b.amount - a.amount);

            // Build budget utilization status
            const budgetProgress = budgets.map((b) => {
                const spent = expenseByCategory[b.category] || 0;
                const percent = b.limitAmount > 0 ? Math.round((spent / b.limitAmount) * 100) : 0;
                return {
                    ...b,
                    spent,
                    remaining: b.limitAmount - spent,
                    percent
                };
            });

            // Build 6-month cashflow trend
            const cashflowSeries = this._buildCashflowSeries(allTransactions, month, 6);

            return {
                status: 200,
                body: {
                    month,
                    kpis: {
                        totalBalance,
                        monthlyIncome,
                        monthlyExpense,
                        monthlySavings,
                        savingsRate
                    },
                    categoryBreakdown,
                    budgetProgress,
                    cashflowSeries,
                    recentTransactions: allTransactions.slice(0, 6),
                    accounts,
                    goals
                }
            };
        });
    }

    /**
     * Compute monthly income vs expense totals for the last N months ending at targetMonth.
     * @param {Array<Object>} transactions - All transactions.
     * @param {string} targetMonth - YYYY-MM anchor month.
     * @param {number} count - Number of months to include.
     * @returns {Array<Object>} Ordered cashflow series.
     * @private
     */
    _buildCashflowSeries(transactions, targetMonth, count) {
        const [yearStr, monthStr] = targetMonth.split('-');
        const anchor = new Date(Number(yearStr), Number(monthStr) - 1, 1);
        const series = [];

        for (let i = count - 1; i >= 0; i--) {
            const d = new Date(anchor.getFullYear(), anchor.getMonth() - i, 1);
            const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            let income = 0;
            let expense = 0;

            for (const tx of transactions) {
                if (tx.date.startsWith(ym)) {
                    if (tx.type === 'income') income += tx.amount;
                    if (tx.type === 'expense') expense += tx.amount;
                }
            }

            series.push({
                month: ym,
                label: `T${d.getMonth() + 1}`,
                income,
                expense
            });
        }

        return series;
    }
}

module.exports = AnalyticsService;
