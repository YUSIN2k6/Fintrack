/**
 * @file AppController.js
 * @description Main OOP Frontend Application Controller.
 * Manages view navigation, global month state, modal dialogs, microservice health check,
 * and global "Add Transaction" workflow with integrated Calculator support.
 */

class AppController {
    /**
     * Initialize core services, UI components, and all views.
     */
    constructor() {
        this.api = new ApiClient();
        this.toast = new ToastManager();
        this.calculator = new CalculatorWidget();

        this.currentViewName = 'dashboard';
        this.currentMonth = new Date().toISOString().slice(0, 7);

        this.viewContainer = document.getElementById('view-container');
        this.pageTitleEl = document.getElementById('page-title');
        this.pageSubtitleEl = document.getElementById('page-subtitle');
        this.monthPicker = document.getElementById('global-month-picker');

        this.views = {
            dashboard: new DashboardView(this),
            transactions: new TransactionsView(this),
            accounts: new AccountsView(this),
            budgets: new BudgetsView(this),
            goals: new GoalsView(this)
        };

        this.viewMeta = {
            dashboard: { title: 'Tổng quan tài chính', subtitle: 'Theo dõi dòng tiền, ngân sách và mục tiêu của bạn' },
            transactions: { title: 'Sổ giao dịch', subtitle: 'Ghi chép thu chi, chuyển khoản và xuất báo cáo CSV' },
            accounts: { title: 'Ví & Tài khoản', subtitle: 'Quản lý tiền mặt, tài khoản ngân hàng và ví điện tử' },
            budgets: { title: 'Ngân sách chi tiêu', subtitle: 'Thiết lập hạn mức thông minh để kiểm soát chi tiêu' },
            goals: { title: 'Mục tiêu tiết kiệm', subtitle: 'Tích lũy từng bước cho các dự định quan trọng' }
        };
    }

    /**
     * Start the application UI, bind navigation & controls, and render initial view.
     */
    async init() {
        this.monthPicker.value = this.currentMonth;
        this._bindGlobalEvents();
        await this._checkServicesHealth();
        await this.navigate('dashboard');
    }

    /**
     * Attach sidebar navigation, month picker, calculator toggle, and modal events.
     * @private
     */
    _bindGlobalEvents() {
        document.getElementById('nav-menu').addEventListener('click', (e) => {
            const btn = e.target.closest('.nav-item');
            if (btn && btn.dataset.view) {
                this.navigate(btn.dataset.view);
            }
        });

        this.monthPicker.addEventListener('change', (e) => {
            if (e.target.value) {
                this.currentMonth = e.target.value;
                this.navigate(this.currentViewName);
            }
        });

        document.getElementById('toggle-calculator-btn').addEventListener('click', () => {
            this.calculator.toggle();
        });
        document.getElementById('open-calc-sidebar').addEventListener('click', () => {
            this.calculator.toggle();
        });

        document.getElementById('quick-add-tx-btn').addEventListener('click', () => {
            this.openTransactionModal();
        });

        document.getElementById('quit-app-btn').addEventListener('click', () => {
            if (window.desktopApi && window.desktopApi.quitApp) {
                window.desktopApi.quitApp();
            }
        });

        document.getElementById('modal-close-btn').addEventListener('click', () => this.closeModal());
        document.getElementById('modal-backdrop').addEventListener('click', (e) => {
            if (e.target.id === 'modal-backdrop') this.closeModal();
        });
    }

    /**
     * Verify all 5 microservices are reachable via the API Gateway.
     * @private
     */
    async _checkServicesHealth() {
        const statusEl = document.getElementById('service-status');
        try {
            const health = await this.api.getHealth();
            const count = (health.services || []).length;
            statusEl.innerHTML = `<span class="status-dot"></span><span>${count} Microservices Sẵn Sàng</span>`;
        } catch (_err) {
            statusEl.innerHTML = `<span class="status-dot" style="background:#dc2626;"></span><span>Mất kết nối Gateway</span>`;
        }
    }

    /**
     * Switch active view and render its contents.
     * @param {string} viewName - One of 'dashboard' | 'transactions' | 'accounts' | 'budgets' | 'goals'.
     */
    async navigate(viewName) {
        if (!this.views[viewName]) return;
        this.currentViewName = viewName;

        document.querySelectorAll('.nav-item').forEach((el) => {
            el.classList.toggle('active', el.dataset.view === viewName);
        });

        const meta = this.viewMeta[viewName];
        this.pageTitleEl.textContent = meta.title;
        this.pageSubtitleEl.textContent = meta.subtitle;

        try {
            await this.views[viewName].render(this.viewContainer);
        } catch (err) {
            this.toast.show(err.message || 'Không thể tải dữ liệu', 'error');
        }
    }

    /**
     * Open the shared modal dialog with custom title and HTML body.
     * @param {string} title - Modal heading.
     * @param {string} bodyHtml - Inner HTML content.
     */
    openModal(title, bodyHtml) {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = bodyHtml;
        document.getElementById('modal-backdrop').classList.remove('hidden');
    }

    /**
     * Close the shared modal dialog.
     */
    closeModal() {
        document.getElementById('modal-backdrop').classList.add('hidden');
    }

    /**
     * Open the "Add Transaction" modal from anywhere in the app,
     * with built-in Quick Calculator integration for the amount input.
     */
    async openTransactionModal() {
        const { accounts } = await this.api.getAccounts();
        if (!accounts.length) {
            this.toast.show('Vui lòng tạo ít nhất 1 ví trước khi ghi giao dịch', 'error');
            return;
        }

        const today = new Date().toISOString().slice(0, 10);
        const categories = Formatter.getCategories();

        const html = `
            <form id="tx-modal-form">
                <div class="form-group">
                    <label>Loại giao dịch</label>
                    <select class="select-control" name="type" id="tx-type-select">
                        <option value="expense">Chi tiêu</option>
                        <option value="income">Thu nhập</option>
                        <option value="transfer">Chuyển khoản nội bộ</option>
                    </select>
                </div>

                <div class="form-group">
                    <label>Số tiền (VND)</label>
                    <div class="amount-input-row">
                        <input type="number" class="input-control" name="amount" id="tx-amount-input" min="1000" step="1000" placeholder="Ví dụ: 250000" required />
                        <button type="button" class="btn btn-outline btn-sm" id="tx-open-calc">⊞ Tính nhanh</button>
                    </div>
                </div>

                <div class="form-group" id="tx-category-group">
                    <label>Danh mục</label>
                    <select class="select-control" name="category" id="tx-category-select">
                        ${categories.expense.map((c) => `<option value="${Formatter.escapeHtml(c)}">${Formatter.escapeHtml(c)}</option>`).join('')}
                    </select>
                </div>

                <div class="form-group">
                    <label id="tx-account-label">Ví / Tài khoản</label>
                    <select class="select-control" name="accountId">
                        ${accounts.map((a) => `<option value="${a.id}">${Formatter.escapeHtml(a.name)} (${Formatter.vnd(a.balance)})</option>`).join('')}
                    </select>
                </div>

                <div class="form-group hidden" id="tx-to-account-group">
                    <label>Đến ví / tài khoản</label>
                    <select class="select-control" name="toAccountId">
                        ${accounts.map((a) => `<option value="${a.id}">${Formatter.escapeHtml(a.name)} (${Formatter.vnd(a.balance)})</option>`).join('')}
                    </select>
                </div>

                <div class="form-group">
                    <label>Ngày giao dịch</label>
                    <input type="date" class="input-control" name="date" value="${today}" required />
                </div>

                <div class="form-group">
                    <label>Ghi chú</label>
                    <input type="text" class="input-control" name="note" placeholder="Mô tả ngắn gọn..." />
                </div>

                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" id="tx-cancel-btn">Hủy</button>
                    <button type="submit" class="btn btn-primary">Lưu giao dịch</button>
                </div>
            </form>
        `;

        this.openModal('Ghi giao dịch mới', html);

        const typeSelect = document.getElementById('tx-type-select');
        const catSelect = document.getElementById('tx-category-select');
        const catGroup = document.getElementById('tx-category-group');
        const toAccGroup = document.getElementById('tx-to-account-group');

        typeSelect.addEventListener('change', () => {
            const type = typeSelect.value;
            if (type === 'transfer') {
                catGroup.classList.add('hidden');
                toAccGroup.classList.remove('hidden');
            } else {
                catGroup.classList.remove('hidden');
                toAccGroup.classList.add('hidden');
                const list = type === 'income' ? categories.income : categories.expense;
                catSelect.innerHTML = list
                    .map((c) => `<option value="${Formatter.escapeHtml(c)}">${Formatter.escapeHtml(c)}</option>`)
                    .join('');
            }
        });

        document.getElementById('tx-open-calc').addEventListener('click', () => {
            this.calculator.open((val) => {
                document.getElementById('tx-amount-input').value = val;
            });
        });

        document.getElementById('tx-cancel-btn').addEventListener('click', () => this.closeModal());

        document.getElementById('tx-modal-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            const type = fd.get('type');
            const accountId = fd.get('accountId');
            const toAccountId = type === 'transfer' ? fd.get('toAccountId') : '';

            if (type === 'transfer' && accountId === toAccountId) {
                this.toast.show('Vui lòng chọn 2 ví khác nhau để chuyển khoản', 'error');
                return;
            }

            try {
                await this.api.createTransaction({
                    type,
                    amount: Number(fd.get('amount')),
                    category: type === 'transfer' ? 'Chuyển khoản' : fd.get('category'),
                    accountId,
                    toAccountId,
                    date: fd.get('date'),
                    note: fd.get('note')
                });
                this.closeModal();
                this.toast.show('Đã lưu giao dịch và cập nhật số dư ví!', 'success');
                this.navigate(this.currentViewName);
            } catch (err) {
                this.toast.show(err.message || 'Không thể lưu giao dịch', 'error');
            }
        });
    }
}

// Bootstrap the Desktop UI once DOM is ready
window.addEventListener('DOMContentLoaded', () => {
    const app = new AppController();
    app.init();
});
