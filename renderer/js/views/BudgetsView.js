/**
 * @file BudgetsView.js
 * @description OOP View for setting and monitoring monthly category spending budgets.
 */

class BudgetsView {
    /**
     * @param {AppController} app - Main application controller.
     */
    constructor(app) {
        this.app = app;
    }

    /**
     * Render monthly budget cards with spent vs limit progress bars.
     * @param {HTMLElement} container - Target DOM element.
     */
    async render(container) {
        const dashboard = await this.app.api.getDashboard(this.app.currentMonth);
        const budgets = dashboard.budgetProgress || [];

        container.innerHTML = `
            <div class="card" style="margin-bottom:20px;">
                <div class="card-header" style="margin-bottom:0;">
                    <div>
                        <div class="card-title">Ngân sách tháng ${this.app.currentMonth}</div>
                        <div class="card-subtitle">Kiểm soát hạn mức chi tiêu theo từng danh mục</div>
                    </div>
                    <button class="btn btn-primary" id="budget-add-btn">+ Thiết lập ngân sách</button>
                </div>
            </div>

            <div class="grid-3">
                ${
                    budgets.length
                        ? budgets.map((b) => this._renderBudgetCard(b)).join('')
                        : '<div class="card empty-state" style="grid-column:1/-1;">Chưa có ngân sách nào cho tháng này</div>'
                }
            </div>
        `;

        document.getElementById('budget-add-btn').addEventListener('click', () => {
            this._openCreateModal(container);
        });

        container.querySelectorAll('[data-del-budget]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                await this.app.api.deleteBudget(btn.dataset.delBudget);
                this.app.toast.show('Đã xóa ngân sách', 'success');
                this.render(container);
            });
        });
    }

    /**
     * Render a single category budget card.
     * @private
     */
    _renderBudgetCard(b) {
        const barClass = b.percent >= 100 ? 'danger' : b.percent >= 75 ? 'warn' : '';
        const statusText =
            b.remaining >= 0
                ? `Còn lại ${Formatter.vnd(b.remaining)}`
                : `Vượt ${Formatter.vnd(Math.abs(b.remaining))}`;

        return `
            <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                    <h3 style="font-size:16px;">${Formatter.escapeHtml(b.category)}</h3>
                    <button class="btn btn-danger-ghost btn-sm" data-del-budget="${b.id}">Xóa</button>
                </div>
                <div style="margin-top:12px;font-size:13px;color:#475569;">
                    Đã chi: <strong class="tabular-nums">${Formatter.vnd(b.spent)}</strong>
                </div>
                <div class="progress-track">
                    <div class="progress-fill ${barClass}" style="width:${Math.min(b.percent, 100)}%;"></div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:12px;color:#64748B;">
                    <span>Hạn mức: <strong>${Formatter.vnd(b.limitAmount)}</strong></span>
                    <span>${statusText} (${b.percent}%)</span>
                </div>
            </div>
        `;
    }

    /**
     * Open modal to create or update a category budget.
     * @private
     */
    _openCreateModal(container) {
        const categories = Formatter.getCategories().expense;
        const html = `
            <form id="budget-form">
                <div class="form-group">
                    <label>Danh mục chi tiêu</label>
                    <select class="select-control" name="category">
                        ${categories.map((c) => `<option value="${Formatter.escapeHtml(c)}">${Formatter.escapeHtml(c)}</option>`).join('')}
                    </select>
                </div>
                <div class="form-group">
                    <label>Hạn mức tháng ${this.app.currentMonth} (VND)</label>
                    <div class="amount-input-row">
                        <input type="number" class="input-control" name="limitAmount" id="budget-limit-input" min="1000" step="1000" placeholder="Ví dụ: 3000000" required />
                        <button type="button" class="btn btn-outline btn-sm" id="budget-open-calc">⊞ Tính nhanh</button>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" id="budget-cancel-btn">Hủy</button>
                    <button type="submit" class="btn btn-primary">Lưu ngân sách</button>
                </div>
            </form>
        `;

        this.app.openModal('Thiết lập ngân sách', html);
        document.getElementById('budget-cancel-btn').addEventListener('click', () => this.app.closeModal());
        document.getElementById('budget-open-calc').addEventListener('click', () => {
            this.app.calculator.open((val) => {
                document.getElementById('budget-limit-input').value = val;
            });
        });

        document.getElementById('budget-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            await this.app.api.saveBudget({
                category: fd.get('category'),
                limitAmount: Number(fd.get('limitAmount')),
                month: this.app.currentMonth
            });
            this.app.closeModal();
            this.app.toast.show('Đã lưu ngân sách!', 'success');
            this.render(container);
        });
    }
}
