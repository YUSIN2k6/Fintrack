/**
 * @file AccountsView.js
 * @description OOP View for managing personal wallets, bank accounts, e-wallets, and savings.
 */

class AccountsView {
    /**
     * @param {AppController} app - Main application controller.
     */
    constructor(app) {
        this.app = app;
    }

    /**
     * Render all accounts and total net worth summary.
     * @param {HTMLElement} container - Target DOM element.
     */
    async render(container) {
        const { accounts, totalBalance } = await this.app.api.getAccounts();

        container.innerHTML = `
            <div class="card" style="margin-bottom:20px;">
                <div class="card-header" style="margin-bottom:0;">
                    <div>
                        <div class="card-subtitle">Tổng số dư tất cả ví</div>
                        <div class="kpi-value" style="margin-top:4px;">${Formatter.vnd(totalBalance)}</div>
                    </div>
                    <button class="btn btn-primary" id="acc-add-btn">+ Thêm ví / tài khoản</button>
                </div>
            </div>

            <div class="grid-3">
                ${accounts.map((acc) => this._renderAccountCard(acc)).join('')}
            </div>
        `;

        document.getElementById('acc-add-btn').addEventListener('click', () => {
            this._openCreateModal(container);
        });

        container.querySelectorAll('[data-del-acc]').forEach((btn) => {
            btn.addEventListener('click', async () => {
                await this.app.api.deleteAccount(btn.dataset.delAcc);
                this.app.toast.show('Đã xóa tài khoản', 'success');
                this.render(container);
            });
        });
    }

    /**
     * Render a single luxury white wallet card.
     * @private
     */
    _renderAccountCard(acc) {
        return `
            <div class="card" style="border-top: 4px solid ${Formatter.escapeHtml(acc.color)};">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;">
                    <div>
                        <span class="badge badge-neutral">${Formatter.accountType(acc.type)}</span>
                        <h3 style="font-size:17px;margin-top:10px;">${Formatter.escapeHtml(acc.name)}</h3>
                    </div>
                    <button class="btn btn-danger-ghost btn-sm" data-del-acc="${acc.id}">Xóa</button>
                </div>
                <div class="kpi-value" style="margin:16px 0 8px;">${Formatter.vnd(acc.balance)}</div>
                <div style="font-size:12px;color:#64748B;">${Formatter.escapeHtml(acc.note || 'Không có ghi chú')}</div>
            </div>
        `;
    }

    /**
     * Open modal to create a new wallet/account.
     * @private
     */
    _openCreateModal(container) {
        const html = `
            <form id="acc-form">
                <div class="form-group">
                    <label>Tên ví / tài khoản</label>
                    <input type="text" class="input-control" name="name" placeholder="Ví dụ: Techcombank, Ví tiền mặt..." required />
                </div>
                <div class="form-group">
                    <label>Loại tài khoản</label>
                    <select class="select-control" name="type">
                        <option value="cash">Tiền mặt</option>
                        <option value="bank">Ngân hàng</option>
                        <option value="ewallet">Ví điện tử</option>
                        <option value="savings">Tiết kiệm</option>
                        <option value="credit">Thẻ tín dụng</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Số dư ban đầu (VND)</label>
                    <div class="amount-input-row">
                        <input type="number" class="input-control" name="balance" id="acc-balance-input" value="0" required />
                        <button type="button" class="btn btn-outline btn-sm" id="acc-open-calc">⊞ Tính nhanh</button>
                    </div>
                </div>
                <div class="form-group">
                    <label>Ghi chú</label>
                    <input type="text" class="input-control" name="note" placeholder="Mục đích sử dụng..." />
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" id="acc-cancel-btn">Hủy</button>
                    <button type="submit" class="btn btn-primary">Lưu tài khoản</button>
                </div>
            </form>
        `;

        this.app.openModal('Thêm ví / tài khoản mới', html);
        document.getElementById('acc-cancel-btn').addEventListener('click', () => this.app.closeModal());
        document.getElementById('acc-open-calc').addEventListener('click', () => {
            this.app.calculator.open((val) => {
                document.getElementById('acc-balance-input').value = val;
            });
        });

        document.getElementById('acc-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const fd = new FormData(e.target);
            await this.app.api.createAccount({
                name: fd.get('name'),
                type: fd.get('type'),
                balance: Number(fd.get('balance')),
                note: fd.get('note')
            });
            this.app.closeModal();
            this.app.toast.show('Đã tạo tài khoản mới!', 'success');
            this.render(container);
        });
    }
}
