/**
 * @file GoalsView.js
 * @description OOP View for managing personal savings goals and quick deposits.
 */

class GoalsView {
    /**
     * @param {AppController} app - Main application controller.
     */
    constructor(app) {
        this.app = app;
    }

    /**
     * Fetch goals and render cards.
     * @param {HTMLElement} container - Target DOM element.
     */
    async render(container) {
        const { goals } = await this.app.api.getGoals();

        container.innerHTML = `
            <div class="card" style="margin-bottom:20px;">
                <div class="card-header" style="margin-bottom:0;">
                    <div>
                        <div class="card-title">Mục tiêu tiết kiệm</div>
                        <div class="card-subtitle">Xây dựng quỹ dự phòng và các kế hoạch tương lai</div>
                    </div>
                    <button class="btn btn-primary" id="goal-add-btn">+ Thêm mục tiêu</button>
                </div>
            </div>

            <div class="grid-3">
                ${
                    goals.length
                        ? goals.map((g) => this._renderGoalCard(g)).join('')
                        : '<div class="card empty-state" style="grid-column:1/-1;">Chưa có mục tiêu tiết kiệm nào</div>'
                }
            </div>
        `;

        document.getElementById('goal-add-btn').addEventListener('click', () => {
            this._openCreateModal(container);
        });

        container.querySelectorAll('[data-deposit-goal]').forEach((btn) => {
            btn.addEventListener('click', () => {
                this._openDepositModal(container, btn.dataset.depositGoal, btn.dataset.goalName);
            });
        });

        container.querySelectorAll('[data-del-goal]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                await this.app.api.deleteGoal(btn.dataset.delGoal);
                this.app.toast.show('Đã xóa mục tiêu', 'success');
                this.render(container);
            });
        });
    }

    /**
     * Render a single savings goal card.
     * @private
     */
    _renderGoalCard(g) {
        const pct = g.targetAmount > 0 ? Math.min(Math.round((g.currentAmount / g.targetAmount) * 100), 100) : 0;
        const remaining = Math.max(0, g.targetAmount - g.currentAmount);

        return `
            <div class="card">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                    <div>
                        <h3 style="font-size:16px;">${Formatter.escapeHtml(g.name)}</h3>
                        <span style="font-size:12px;color:#94A3B8;">
                            ${g.deadline ? 'Hạn: ' + Formatter.date(g.deadline) : 'Không giới hạn thời gian'}
                        </span>
                    </div>
                    <button class="btn btn-danger-ghost btn-sm" data-del-goal="${g.id}">Xóa</button>
                </div>

                <div class="kpi-value positive" style="font-size:19px;margin:14px 0 4px;">
                    ${Formatter.vnd(g.currentAmount)}
                </div>
                <div style="font-size:12px;color:#64748B;">
                    Mục tiêu: <strong>${Formatter.vnd(g.targetAmount)}</strong> (${pct}%)
                </div>

                <div class="progress-track">
                    <div class="progress-fill" style="width:${pct}%;"></div>
                </div>

                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;">
                    <span style="font-size:12px;color:#475569;">Còn thiếu: ${Formatter.vnd(remaining)}</span>
                    <button class="btn btn-outline btn-sm" data-deposit-goal="${g.id}" data-goal-name="${Formatter.escapeHtml(g.name)}">
                        + Nạp tiền
                    </button>
                </div>
            </div>
        `;
    }

    /**
     * Open modal to create a new savings goal.
     * @private
     */
    _openCreateModal(container) {
        const html = `
            <form id="goal-form">
                <div class="form-group">
                    <label>Tên mục tiêu</label>
                    <input type="text" class="input-control" name="name" placeholder="Ví dụ: Mua xe, Quỹ khẩn cấp..." required />
                </div>
                <div class="form-group">
                    <label>Số tiền mục tiêu (VND)</label>
                    <div class="amount-input-row">
                        <input type="number" class="input-control" name="targetAmount" id="goal-target-input" min="1000" required />
                        <button type="button" class="btn btn-outline btn-sm" id="goal-open-calc">⊞ Tính nhanh</button>
                    </div>
                </div>
                <div class="form-group">
                    <label>Số tiền đã có ban đầu (VND)</label>
                    <input type="number" class="input-control" name="currentAmount" value="0" min="0" />
                </div>
                <div class="form-group">
                    <label>Ngày hoàn thành dự kiến</label>
                    <input type="date" class="input-control" name="deadline" />
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" id="goal-cancel-btn">Hủy</button>
                    <button type="submit" class="btn btn-primary">Tạo mục tiêu</button>
                </div>
            </form>
        `;

        this.app.openModal('Thêm mục tiêu tiết kiệm', html);
        document.getElementById('goal-cancel-btn').addEventListener('click', () => this.app.closeModal());
        document.getElementById('goal-open-calc').addEventListener('click', () => {
            this.app.calculator.open((val) => {
                document.getElementById('goal-target-input').value = val;
            });
        });

        document.getElementById('goal-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            await this.app.api.createGoal({
                name: fd.get('name'),
                targetAmount: Number(fd.get('targetAmount')),
                currentAmount: Number(fd.get('currentAmount') || 0),
                deadline: fd.get('deadline')
            });
            this.app.closeModal();
            this.app.toast.show('Đã tạo mục tiêu mới!', 'success');
            this.render(container);
        });
    }

    /**
     * Open modal to deposit funds into an existing goal.
     * @private
     */
    _openDepositModal(container, goalId, goalName) {
        const html = `
            <form id="deposit-form">
                <p style="font-size:13px;color:#475569;margin-bottom:14px;">
                    Nạp thêm tiền vào mục tiêu: <strong>${goalName}</strong>
                </p>
                <div class="form-group">
                    <label>Số tiền nạp (VND)</label>
                    <div class="amount-input-row">
                        <input type="number" class="input-control" name="amount" id="deposit-amount-input" min="1000" required />
                        <button type="button" class="btn btn-outline btn-sm" id="deposit-open-calc">⊞ Tính nhanh</button>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" id="deposit-cancel-btn">Hủy</button>
                    <button type="submit" class="btn btn-emerald">Xác nhận nạp</button>
                </div>
            </form>
        `;

        this.app.openModal('Nạp tiền vào mục tiêu', html);
        document.getElementById('deposit-cancel-btn').addEventListener('click', () => this.app.closeModal());
        document.getElementById('deposit-open-calc').addEventListener('click', () => {
            this.app.calculator.open((val) => {
                document.getElementById('deposit-amount-input').value = val;
            });
        });

        document.getElementById('deposit-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            await this.app.api.depositGoal(goalId, Number(fd.get('amount')));
            this.app.closeModal();
            this.app.toast.show('Đã nạp tiền vào mục tiêu!', 'success');
            this.render(container);
        });
    }
}
