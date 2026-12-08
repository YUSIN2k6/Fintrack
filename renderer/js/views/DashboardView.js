/**
 * @file DashboardView.js
 * @description OOP View rendering the executive Dashboard: KPI cards, 6-month Cashflow Chart,
 * Expense Category Donut Chart, Budget utilization, and Recent Transactions.
 */

class DashboardView {
    /**
     * @param {AppController} app - Reference to the main application controller.
     */
    constructor(app) {
        this.app = app;
    }

    /**
     * Fetch dashboard analytics and render into the container.
     * @param {HTMLElement} container - Target DOM element.
     */
    async render(container) {
        const data = await this.app.api.getDashboard(this.app.currentMonth);
        const { kpis, cashflowSeries, categoryBreakdown, budgetProgress, recentTransactions, accounts } = data;
        const accountMap = Object.fromEntries(accounts.map((a) => [a.id, a.name]));

        container.innerHTML = `
            <div class="kpi-grid">
                <div class="kpi-card">
                    <div class="kpi-label">Tổng tài sản ròng</div>
                    <div class="kpi-value">${Formatter.vnd(kpis.totalBalance)}</div>
                    <div class="kpi-sub">${accounts.length} ví &amp; tài khoản đang hoạt động</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-label">Thu nhập tháng</div>
                    <div class="kpi-value positive">+${Formatter.vnd(kpis.monthlyIncome)}</div>
                    <div class="kpi-sub">Tổng các khoản thu trong tháng</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-label">Chi tiêu tháng</div>
                    <div class="kpi-value negative">-${Formatter.vnd(kpis.monthlyExpense)}</div>
                    <div class="kpi-sub">Tổng các khoản chi trong tháng</div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-label">Tiết kiệm ròng</div>
                    <div class="kpi-value ${kpis.monthlySavings >= 0 ? 'positive' : 'negative'}">
                        ${Formatter.vnd(kpis.monthlySavings)}
                    </div>
                    <div class="kpi-sub">Tỷ lệ tiết kiệm: <strong>${kpis.savingsRate}%</strong></div>
                </div>
            </div>

            <div class="grid-2">
                <div class="card">
                    <div class="card-header">
                        <div>
                            <div class="card-title">Dòng tiền 6 tháng gần nhất</div>
                            <div class="card-subtitle">So sánh thu nhập và chi tiêu theo tháng</div>
                        </div>
                    </div>
                    <div class="chart-container" id="dash-cashflow-chart"></div>
                </div>

                <div class="card">
                    <div class="card-header">
                        <div>
                            <div class="card-title">Cơ cấu chi tiêu</div>
                            <div class="card-subtitle">Phân bổ theo danh mục tháng này</div>
                        </div>
                    </div>
                    <div class="chart-container" id="dash-donut-chart"></div>
                </div>
            </div>

            <div class="grid-equal-2">
                <div class="card">
                    <div class="card-header">
                        <div class="card-title">Giao dịch gần đây</div>
                        <button class="link-btn" id="dash-see-all-tx">Xem tất cả →</button>
                    </div>
                    ${this._renderRecentTable(recentTransactions, accountMap)}
                </div>

                <div class="card">
                    <div class="card-header">
                        <div class="card-title">Theo dõi ngân sách</div>
                        <button class="link-btn" id="dash-see-budgets">Quản lý →</button>
                    </div>
                    ${this._renderBudgetSummary(budgetProgress)}
                </div>
            </div>
        `;

        ChartRenderer.renderCashflowChart(
            document.getElementById('dash-cashflow-chart'),
            cashflowSeries
        );
        ChartRenderer.renderExpenseDonut(
            document.getElementById('dash-donut-chart'),
            categoryBreakdown
        );

        document.getElementById('dash-see-all-tx').addEventListener('click', () => {
            this.app.navigate('transactions');
        });
        document.getElementById('dash-see-budgets').addEventListener('click', () => {
            this.app.navigate('budgets');
        });
    }

    /**
     * Render compact recent transactions table.
     * @private
     */
    _renderRecentTable(transactions, accountMap) {
        if (!transactions.length) {
            return '<div class="empty-state">Chưa có giao dịch nào</div>';
        }

        const rows = transactions
            .map((tx) => {
                const sign = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
                const cls = `amount-${tx.type}`;
                return `
                    <tr>
                        <td>
                            <div style="font-weight:bold;">${Formatter.escapeHtml(tx.category)}</div>
                            <div style="font-size:11px;color:#94a3b8;">
                                ${Formatter.date(tx.date)} • ${Formatter.escapeHtml(accountMap[tx.accountId] || 'Ví đã xóa')}
                            </div>
                        </td>
                        <td class="amount-cell ${cls}">${sign}${Formatter.vnd(tx.amount)}</td>
                    </tr>
                `;
            })
            .join('');

        return `<table class="data-table"><tbody>${rows}</tbody></table>`;
    }

    /**
     * Render compact budget progress list.
     * @private
     */
    _renderBudgetSummary(budgets) {
        if (!budgets.length) {
            return '<div class="empty-state">Chưa thiết lập ngân sách cho tháng này</div>';
        }

        return budgets
            .slice(0, 5)
            .map((b) => {
                const barClass = b.percent >= 100 ? 'danger' : b.percent >= 75 ? 'warn' : '';
                return `
                    <div style="margin-bottom:14px;">
                        <div style="display:flex;justify-content:space-between;font-size:13px;">
                            <strong>${Formatter.escapeHtml(b.category)}</strong>
                            <span class="tabular-nums">${Formatter.vnd(b.spent)} / ${Formatter.vnd(b.limitAmount)}</span>
                        </div>
                        <div class="progress-track">
                            <div class="progress-fill ${barClass}" style="width:${Math.min(b.percent, 100)}%;"></div>
                        </div>
                    </div>
                `;
            })
            .join('');
    }
}
