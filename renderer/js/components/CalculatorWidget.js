/**
 * @file CalculatorWidget.js
 * @description Integrated OOP Quick Calculator component.
 * Supports standard arithmetic, VND "000" quick-thousand entry, calculation history,
 * keyboard shortcuts (Ctrl+K to toggle), and direct "Apply to Amount Input" binding.
 */

class CalculatorWidget {
    /**
     * Initialize the CalculatorWidget and bind DOM events.
     */
    constructor() {
        this.panel = document.getElementById('calculator-panel');
        this.exprEl = document.getElementById('calc-expression');
        this.resultEl = document.getElementById('calc-result');
        this.applyBar = document.getElementById('calc-apply-bar');
        this.applyBtn = document.getElementById('calc-apply-btn');
        this.historyListEl = document.getElementById('calc-history-list');

        this.expression = '';
        this.lastResult = 0;
        this.history = [];
        this.applyCallback = null;

        this._bindEvents();
        this._render();
    }

    /**
     * Wire up button clicks and global keyboard shortcuts.
     * @private
     */
    _bindEvents() {
        document.getElementById('calc-close-btn').addEventListener('click', () => this.hide());
        document.getElementById('calc-clear-history').addEventListener('click', () => {
            this.history = [];
            this._renderHistory();
        });

        document.getElementById('calc-grid').addEventListener('click', (e) => {
            const btn = e.target.closest('button');
            if (!btn) return;

            const value = btn.dataset.value;
            const action = btn.dataset.action;

            if (value !== undefined) this.append(value);
            if (action === 'clear') this.clear();
            if (action === 'backspace') this.backspace();
            if (action === 'percent') this.applyPercent();
            if (action === 'equals') this.evaluate();
        });

        this.applyBtn.addEventListener('click', () => {
            const val = this.evaluate(false);
            if (typeof this.applyCallback === 'function') {
                this.applyCallback(Math.max(0, Math.round(val)));
            }
            this.hide();
        });

        // Keyboard support when calculator is open, plus Ctrl+K toggle anywhere
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                this.toggle();
                return;
            }
            if (this.panel.classList.contains('hidden')) return;

            // Avoid hijacking typing if focus is inside an input/textarea
            const tag = document.activeElement && document.activeElement.tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
                if (e.key === 'Escape') this.hide();
                return;
            }

            if (/^[0-9+\-*/.]$/.test(e.key)) {
                e.preventDefault();
                this.append(e.key);
            } else if (e.key === 'Enter' || e.key === '=') {
                e.preventDefault();
                this.evaluate();
            } else if (e.key === 'Backspace') {
                e.preventDefault();
                this.backspace();
            } else if (e.key === 'Escape') {
                this.hide();
            }
        });
    }

    /**
     * Show the calculator, optionally bound to an input callback.
     * @param {Function|null} [onApply=null] - Callback receiving the calculated integer VND amount.
     */
    open(onApply = null) {
        this.applyCallback = onApply;
        this.applyBar.classList.toggle('hidden', typeof onApply !== 'function');
        this.panel.classList.remove('hidden');
    }

    /**
     * Hide the calculator panel.
     */
    hide() {
        this.panel.classList.add('hidden');
        this.applyCallback = null;
        this.applyBar.classList.add('hidden');
    }

    /**
     * Toggle visibility of the calculator panel.
     */
    toggle() {
        if (this.panel.classList.contains('hidden')) {
            this.open(null);
        } else {
            this.hide();
        }
    }

    /**
     * Append digits or operators safely to the expression.
     * @param {string} token - Character or '000' token.
     */
    append(token) {
        const operators = ['+', '-', '*', '/'];
        const lastChar = this.expression.slice(-1);

        if (operators.includes(token)) {
            if (!this.expression && this.lastResult) {
                this.expression = String(this.lastResult);
            }
            if (!this.expression) return;
            if (operators.includes(lastChar)) {
                this.expression = this.expression.slice(0, -1) + token;
                this._render();
                return;
            }
        }

        this.expression += token;
        this._render();
    }

    /**
     * Clear the current expression and reset display.
     */
    clear() {
        this.expression = '';
        this.lastResult = 0;
        this._render();
    }

    /**
     * Remove the last character from the expression.
     */
    backspace() {
        this.expression = this.expression.slice(0, -1);
        this._render();
    }

    /**
     * Divide current evaluated value by 100.
     */
    applyPercent() {
        const val = this.evaluate(false);
        this.lastResult = Math.round(val / 100);
        this.expression = String(this.lastResult);
        this._render();
    }

    /**
     * Safely parse and evaluate a basic arithmetic expression (+, -, *, /, .).
     * Never uses eval() on arbitrary strings.
     * @param {boolean} [recordHistory=true] - Whether to save to history list.
     * @returns {number} Evaluated numeric result.
     */
    evaluate(recordHistory = true) {
        if (!this.expression) return this.lastResult;

        const sanitized = this.expression.replace(/[^0-9+\-*/.]/g, '');
        if (!sanitized || /[+\-*/.]$/.test(sanitized)) {
            return this.lastResult;
        }

        try {
            const result = Function(`"use strict"; return (${sanitized});`)();
            if (!Number.isFinite(result)) return 0;

            const rounded = Math.round(result);
            if (recordHistory && sanitized !== String(rounded)) {
                this.history.unshift({ expr: this.expression, result: rounded });
                if (this.history.length > 8) this.history.pop();
                this._renderHistory();
            }

            this.lastResult = rounded;
            if (recordHistory) {
                this.expression = String(rounded);
            }
            this._render();
            return rounded;
        } catch (_err) {
            return this.lastResult;
        }
    }

    /**
     * Update the calculator display elements.
     * @private
     */
    _render() {
        const prettyExpr = (this.expression || '0')
            .replace(/\*/g, ' × ')
            .replace(/\//g, ' ÷ ')
            .replace(/\+/g, ' + ')
            .replace(/-/g, ' − ');

        this.exprEl.textContent = prettyExpr;

        // Live preview of current numeric value
        const preview = this._tryPreview();
        this.resultEl.textContent = Formatter.vnd(preview);
    }

    /**
     * Compute a non-mutating live preview of the current expression.
     * @returns {number}
     * @private
     */
    _tryPreview() {
        if (!this.expression) return this.lastResult;
        const sanitized = this.expression.replace(/[^0-9+\-*/.]/g, '').replace(/[+\-*/.]+$/, '');
        if (!sanitized) return 0;
        try {
            const val = Function(`"use strict"; return (${sanitized});`)();
            return Number.isFinite(val) ? Math.round(val) : 0;
        } catch (_e) {
            return 0;
        }
    }

    /**
     * Render the calculation history list.
     * @private
     */
    _renderHistory() {
        if (!this.history.length) {
            this.historyListEl.innerHTML = '<li class="calc-history-empty">Chưa có phép tính nào</li>';
            return;
        }

        this.historyListEl.innerHTML = this.history
            .map(
                (item, idx) => `
                <li data-idx="${idx}">
                    <span>${Formatter.escapeHtml(item.expr)}</span>
                    <strong class="tabular-nums">${Formatter.vnd(item.result)}</strong>
                </li>
            `
            )
            .join('');

        this.historyListEl.querySelectorAll('li[data-idx]').forEach((li) => {
            li.addEventListener('click', () => {
                const entry = this.history[Number(li.dataset.idx)];
                if (!entry) return;
                this.expression = String(entry.result);
                this.lastResult = entry.result;
                this._render();
            });
        });
    }
}
