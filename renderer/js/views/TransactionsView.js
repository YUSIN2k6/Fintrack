/**
 * @file TransactionsView.js
 * @description OOP View for managing income, expense, and transfer transactions.
 * Supports multi-criteria filtering, inline quick-calculator integration, and CSV export.
 */

class TransactionsView {
    /**
     * @param {AppController} app - Main application controller.
     */
    constructor(app) {
        this.app = app;
        this.filters = {
            type: 'all',
            category: 'all',
            accountId: 'all',
            q: ''
        };
    }

    /**
     * Fetch transactions and accounts, then render the view.
     * @param {HTMLElement} container - Target DOM element.
     */
    async render(container) {
        const [txRes, accRes] = await Promise.all([
            this.app.api.getTransactions({
                month: this.app.currentMonth,
                type: this.filters.type,
                category: this.filters.category,
                accountId: this.filters.accountId,
                q: this.filters.q
            }),
            this.app.api.getAccounts()
        ]);

        const transactions = txRes.transactions || [];
        const accounts = accRes.accounts || [];
        const accountMap = Object.fromEntries(accounts.map((a) => [a.id, a.name]));
        const allCategories = [
            ...Formatter.getCategories().income,
            ...Formatter.getCategories().expense
        ];

        container.innerHTML = `
            <div class="card">
                <div class="card-header">
                    <div>
                        <div class="card-title">Sổ giao dịch tháng ${this.app.currentMonth}</div>
                        <div class="card-subtitle">Hiển thị ${transactions.length} giao dịch</div>
                    </div>
                    <div style="display:flex;gap:10px;">
                        <button class="btn btn-outline btn-sm" id="tx-export-csv">Xuất CSV</button>
                        <button class="btn btn-primary btn-sm" id="tx-add-btn">+ Ghi giao dịch</button>
                    </div>
                </div>

                <div class="filter-bar">
                    <input type="text" id="tx-search" class="input-control" placeholder="Tìm theo ghi chú, danh mục..." value="${Formatter.escapeHtml(this.filters.q)}" style="min-width:220px;" />
                    <select id="tx-filter-type" class="select-control">
                        <option value="all" ${this.filters.type === 'all' ? 'selected' : ''}>Tất cả loại</option>
                        <option value="income" ${this.filters.type === 'income' ? 'selected' : ''}>Thu nhập</option>
                        <option value="expense" ${this.filters.type === 'expense' ? 'selected' : ''}>Chi tiêu</option>
                        <option value="transfer" ${this.filters.type === 'transfer' ? 'selected' : ''}>Chuyển khoản</option>
                    </select>
                    <select id="tx-filter-account" class="select-control">
                        <option value="all">Tất cả ví</option>
                        ${accounts.map((a) => `<option value="${a.id}" ${this.filters.accountId === a.id ? 'selected' : ''}>${Formatter.escapeHtml(a.name)}</option>`).join('')}
                    </select>
                    <select id="tx-filter-category" class="select-control">
                        <option value="all">Tất cả danh mục</option>
                        ${allCategories.map((c) => `<option value="${Formatter.escapeHtml(c)}" ${this.filters.category === c ? 'selected' : ''}>${Formatter.escapeHtml(c)}</option>`).join('')}
                    </select>
                </div>

                <div class="table-wrap">
                    ${this._renderTable(transactions, accountMap)}
                </div>
            </div>
        `;

        this._bindEvents(container, transactions, accountMap);
    }

    /**
     * Render the transactions HTML table.
     * @private
     */
    _renderTable(transactions, accountMap) {
        if (!transactions.length) {
            return '<div class="empty-state">Không tìm thấy giao dịch nào phù hợp</div>';
        }

        const rows = transactions
            .map((tx) => {
                const sign = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
                const badgeCls = `badge-${tx.type}`;
                const amtCls = `amount-${tx.type}`;
                const accountLabel =
                    tx.type === 'transfer' && tx.toAccountId
                        ? `${accountMap[tx.accountId] || 'Ví đã xóa'} → ${accountMap[tx.toAccountId] || 'Ví đã xóa'}`
                        : accountMap[tx.accountId] || 'Ví đã xóa';

                return `
                    <tr>
                        <td>${Formatter.date(tx.date)}</td>
                        <td><span class="badge ${badgeCls}">${Formatter.txType(tx.type)}</span></td>
                        <td><strong>${Formatter.escapeHtml(tx.category)}</strong></td>
                        <td>${Formatter.escapeHtml(accountLabel)}</td>
                        <td style="color:#475569;">${Formatter.escapeHtml(tx.note || '—')}</td>
                        <td class="amount-cell ${amtCls}">${sign}${Formatter.vnd(tx.amount)}</td>
                        <td style="text-align:right;white-space:nowrap;">
                            <button class="btn btn-danger-ghost btn-sm" data-delete-id="${tx.id}">Xóa</button>
                        </td>
                    </tr>
                `;
            })
            .join('');

        return `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Ngày</th>
                        <th>Loại</th>
                        <th>Danh mục</th>
                        <th>Tài khoản</th>
                        <th>Ghi chú</th>
                        <th style="text-align:right;">Số tiền</th>
                        <th style="text-align:right;">Thao tác</th>
                    </tr>
                </thead>
                <tbody>${rows}</tbody>
            </table>
        `;
    }

    /**
     * Attach filter, export, add, and delete event listeners.
     * @private
     */
    _bindEvents(container, transactions, accountMap) {
        const refresh = () => this.render(container);

        document.getElementById('tx-add-btn').addEventListener('click', () => {
            this.app.openTransactionModal();
        });

        document.getElementById('tx-filter-type').addEventListener('change', (e) => {
            this.filters.type = e.target.value;
            refresh();
        });
        document.getElementById('tx-filter-account').addEventListener('change', (e) => {
            this.filters.accountId = e.target.value;
            refresh();
        });
        document.getElementById('tx-filter-category').addEventListener('change', (e) => {
            this.filters.category = e.target.value;
            refresh();
        });

        const searchEl = document.getElementById('tx-search');
        searchEl.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                this.filters.q = e.target.value;
                refresh();
            }
        });

        document.getElementById('tx-export-csv').addEventListener('click', async () => {
            const header = ['Ngay', 'Loai', 'Danh muc', 'Tai khoan', 'Ghi chu', 'So tien (VND)'];
            const lines = transactions.map((tx) => [
                tx.date,
                Formatter.txType(tx.type),
                `"${tx.category.replace(/"/g, '""')}"`,
                `"${(accountMap[tx.accountId] || '').replace(/"/g, '""')}"`,
                `"${(tx.note || '').replace(/"/g, '""')}"`,
                tx.amount
            ].join(','));

            const csv = [header.join(','), ...lines].join('\n');
            if (window.desktopApi && window.desktopApi.exportCsv) {
                const res = await window.desktopApi.exportCsv(`giao-dich-${this.app.currentMonth}.csv`, csv);
                if (res.saved) {
                    this.app.toast.show('Đã xuất báo cáo CSV thành công!', 'success');
                }
            }
        });

        container.querySelectorAll('[data-delete-id]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                try {
                    await this.app.api.deleteTransaction(btn.dataset.deleteId);
                    this.app.toast.show('Đã xóa giao dịch và cập nhật lại số dư ví', 'success');
                    refresh();
                } catch (err) {
                    this.app.toast.show(err.message || 'Không thể xóa giao dịch', 'error');
                }
            });
        });
    }
}
