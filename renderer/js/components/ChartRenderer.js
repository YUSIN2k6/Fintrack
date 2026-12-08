/**
 * @file ChartRenderer.js
 * @description Pure OOP SVG chart renderer for Cashflow Column Charts and
 * Expense Category Donut Charts. Works 100% offline with crisp vector graphics.
 */

class ChartRenderer {
    /**
     * Render a 6-month Income vs Expense grouped bar chart inside a container.
     * @param {HTMLElement} container - Target DOM element.
     * @param {Array<Object>} series - Array of { label, income, expense }.
     */
    static renderCashflowChart(container, series = []) {
        if (!series.length) {
            container.innerHTML = '<div class="empty-state">Chưa có dữ liệu dòng tiền</div>';
            return;
        }

        const width = 560;
        const height = 220;
        const padLeft = 18;
        const padBottom = 28;
        const padTop = 18;
        const chartH = height - padBottom - padTop;

        const maxVal = Math.max(
            1,
            ...series.map((s) => Math.max(s.income || 0, s.expense || 0))
        );

        const groupWidth = (width - padLeft * 2) / series.length;
        const barWidth = Math.min(22, groupWidth * 0.28);

        let barsSvg = '';
        series.forEach((item, idx) => {
            const cx = padLeft + idx * groupWidth + groupWidth / 2;
            const incH = Math.round(((item.income || 0) / maxVal) * chartH);
            const expH = Math.round(((item.expense || 0) / maxVal) * chartH);

            const incY = padTop + (chartH - incH);
            const expY = padTop + (chartH - expH);

            barsSvg += `
                <g>
                    <rect x="${cx - barWidth - 3}" y="${incY}" width="${barWidth}" height="${Math.max(incH, 2)}" rx="4" fill="#059669">
                        <title>${item.label} - Thu: ${Formatter.vnd(item.income)}</title>
                    </rect>
                    <rect x="${cx + 3}" y="${expY}" width="${barWidth}" height="${Math.max(expH, 2)}" rx="4" fill="#0F172A">
                        <title>${item.label} - Chi: ${Formatter.vnd(item.expense)}</title>
                    </rect>
                    <text x="${cx}" y="${height - 8}" text-anchor="middle" font-size="11" fill="#64748B">${item.label}</text>
                </g>
            `;
        });

        container.innerHTML = `
            <svg viewBox="0 0 ${width} ${height}" style="width:100%; height:auto; display:block;">
                <line x1="${padLeft}" y1="${padTop + chartH}" x2="${width - padLeft}" y2="${padTop + chartH}" stroke="#E2E8F0" stroke-width="1"/>
                ${barsSvg}
            </svg>
            <div style="display:flex; gap:18px; justify-content:flex-end; font-size:12px; color:#475569; margin-top:6px;">
                <span><span style="display:inline-block;width:10px;height:10px;background:#059669;border-radius:2px;margin-right:6px;"></span>Thu nhập</span>
                <span><span style="display:inline-block;width:10px;height:10px;background:#0F172A;border-radius:2px;margin-right:6px;"></span>Chi tiêu</span>
            </div>
        `;
    }

    /**
     * Render an Expense Category Donut Chart with legend.
     * @param {HTMLElement} container - Target DOM element.
     * @param {Array<Object>} breakdown - Array of { category, amount, percent }.
     */
    static renderExpenseDonut(container, breakdown = []) {
        if (!breakdown.length) {
            container.innerHTML = '<div class="empty-state">Chưa có khoản chi tiêu nào trong tháng này</div>';
            return;
        }

        const palette = ['#0F172A', '#059669', '#1D4ED8', '#B45309', '#DC2626', '#7C3AED', '#64748B'];
        const topItems = breakdown.slice(0, 6);
        const total = topItems.reduce((sum, i) => sum + i.amount, 0) || 1;

        const radius = 58;
        const circumference = 2 * Math.PI * radius;
        let offset = 0;

        const segments = topItems
            .map((item, idx) => {
                const slice = (item.amount / total) * circumference;
                const color = palette[idx % palette.length];
                const seg = `<circle cx="75" cy="75" r="${radius}" fill="transparent" stroke="${color}" stroke-width="20" stroke-dasharray="${slice} ${circumference}" stroke-dashoffset="-${offset}" transform="rotate(-90 75 75)" />`;
                offset += slice;
                return seg;
            })
            .join('');

        const legendHtml = topItems
            .map((item, idx) => {
                const color = palette[idx % palette.length];
                return `
                    <div class="legend-row">
                        <div class="legend-left">
                            <span class="legend-dot" style="background:${color};"></span>
                            <span>${Formatter.escapeHtml(item.category)}</span>
                        </div>
                        <span class="tabular-nums" style="font-weight:bold;">${item.percent}%</span>
                    </div>
                `;
            })
            .join('');

        container.innerHTML = `
            <div class="donut-layout">
                <svg width="150" height="150" viewBox="0 0 150 150">
                    ${segments}
                    <text x="75" y="72" text-anchor="middle" font-size="11" fill="#64748B">Tổng chi</text>
                    <text x="75" y="90" text-anchor="middle" font-size="12" font-weight="bold" fill="#0F172A">${Formatter.vnd(total, false)}</text>
                </svg>
                <div class="donut-legend">${legendHtml}</div>
            </div>
        `;
    }
}
