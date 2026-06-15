// ==========================================
// FINANCE // GRAPHICAL INDICATOR WEBAPP
// STATE MANAGEMENT & SVG CHART ENGINE
// ==========================================

// Initial Mock Data (Historical Months)
const INITIAL_MONTHS = [
    {
        id: "2026-01",
        name: "JAN 2026",
        incomes: [
            { name: "Salary", amount: 120000 },
            { name: "Freelance", amount: 15000 }
        ],
        expenses: [
            { name: "Rent", amount: 25000 },
            { name: "Groceries", amount: 12000 },
            { name: "Fun & Leisure", amount: 8000 }
        ]
    },
    {
        id: "2026-02",
        name: "FEB 2026",
        incomes: [
            { name: "Salary", amount: 120000 },
            { name: "Freelance", amount: 20000 }
        ],
        expenses: [
            { name: "Rent", amount: 25000 },
            { name: "Groceries", amount: 14000 },
            { name: "Utilities", amount: 5000 },
            { name: "Fun & Leisure", amount: 12000 }
        ]
    },
    {
        id: "2026-03",
        name: "MAR 2026",
        incomes: [
            { name: "Salary", amount: 125000 },
            { name: "Freelance", amount: 15000 }
        ],
        expenses: [
            { name: "Rent", amount: 25000 },
            { name: "Groceries", amount: 13000 },
            { name: "Travel", amount: 15000 }
        ]
    },
    {
        id: "2026-04",
        name: "APR 2026",
        incomes: [
            { name: "Salary", amount: 125000 },
            { name: "Consulting", amount: 30000 }
        ],
        expenses: [
            { name: "Rent", amount: 25000 },
            { name: "Groceries", amount: 15000 },
            { name: "Medical", amount: 8000 },
            { name: "Subscriptions", amount: 4000 }
        ]
    },
    {
        id: "2026-05",
        name: "MAY 2026",
        incomes: [
            { name: "Salary", amount: 130000 },
            { name: "Investments", amount: 10000 }
        ],
        expenses: [
            { name: "Rent", amount: 30000 },
            { name: "Groceries", amount: 16000 },
            { name: "Gadgets", amount: 25000 },
            { name: "Transport", amount: 6000 }
        ]
    },
    {
        id: "2026-06",
        name: "JUN 2026",
        incomes: [
            { name: "Salary", amount: 130000 },
            { name: "Freelance", amount: 25000 }
        ],
        expenses: [
            { name: "Rent", amount: 30000 },
            { name: "Groceries", amount: 15000 },
            { name: "Taxes", amount: 10000 },
            { name: "Shopping", amount: 12000 }
        ]
    }
];

// App State
const state = {
    initialBalance: 50000,
    activeMonthId: "2026-06", // Default to last mock month
    predictionMonths: 6,
    trendMethod: "avg-all", // 'current', 'avg-3', 'avg-all'
    months: JSON.parse(JSON.stringify(INITIAL_MONTHS)) // Deep copy
};

// ==========================================
// HELPERS & FORMATTERS
// ==========================================

// Format numeric values into Indian Rupee short codes
function formatCurrencyShort(value) {
    const absVal = Math.abs(value);
    const sign = value < 0 ? "-" : "";
    
    if (absVal >= 10000000) { // 1 Crore
        return `${sign}₹${(absVal / 10000000).toFixed(2)} Cr`;
    } else if (absVal >= 100000) { // 1 Lakh
        return `${sign}₹${(absVal / 100000).toFixed(2)}L`;
    } else if (absVal >= 1000) { // Thousands
        return `${sign}₹${(absVal / 1000).toFixed(1)}k`;
    } else {
        return `${sign}₹${absVal.toFixed(0)}`;
    }
}

// Full comma separated formatting for tooltips
function formatCurrencyFull(value) {
    const sign = value < 0 ? "-" : "";
    const absVal = Math.abs(value);
    
    // Indian Currency separation style (XX,XX,XXX.XX)
    const str = absVal.toFixed(0);
    let lastThree = str.substring(str.length - 3);
    const otherNumbers = str.substring(0, str.length - 3);
    if (otherNumbers !== '') {
        lastThree = ',' + lastThree;
    }
    const res = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + lastThree;
    return `${sign}₹${res}`;
}

// Get standard date strings for creating next months
function getNextMonthLabel(lastMonthId) {
    const parts = lastMonthId.split('-');
    let year = parseInt(parts[0], 10);
    let month = parseInt(parts[1], 10); // 1-12
    
    month++;
    if (month > 12) {
        month = 1;
        year++;
    }
    
    const monthStr = month < 10 ? `0${month}` : `${month}`;
    const id = `${year}-${monthStr}`;
    
    const date = new Date(year, month - 1);
    const name = date.toLocaleString('default', { month: 'short' }).toUpperCase() + ` ${year}`;
    
    return { id, name };
}

// Calculate active totals
function calculateMonthSavings(month) {
    const totalIncome = month.incomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    const totalExpense = month.expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
    return {
        income: totalIncome,
        expenses: totalExpense,
        savings: totalIncome - totalExpense
    };
}

// ==========================================
// CALCULATIONS & TRENDS
// ==========================================

// Calculate predicted savings rate based on state settings
function getTrendSavings() {
    const historical = state.months;
    const len = historical.length;
    
    if (len === 0) return 0;
    
    if (state.trendMethod === 'current') {
        const lastMonth = historical[len - 1];
        const res = calculateMonthSavings(lastMonth);
        return res.savings;
    } 
    
    if (state.trendMethod === 'avg-3') {
        const count = Math.min(3, len);
        let sum = 0;
        for (let i = len - count; i < len; i++) {
            sum += calculateMonthSavings(historical[i]).savings;
        }
        return sum / count;
    }
    
    // Default: 'avg-all'
    const totalSavings = historical.reduce((sum, m) => {
        return sum + calculateMonthSavings(m).savings;
    }, 0);
    return totalSavings / len;
}

// Compile full data for graphing (initial + historical + predicted)
function compileTimelineData() {
    const list = [];
    let cumulative = Number(state.initialBalance);
    
    // 1. Initial State node
    list.push({
        id: "initial",
        name: "START",
        savings: 0,
        cumulative: cumulative,
        isProjected: false,
        isInitial: true
    });
    
    // 2. Historical actuals
    state.months.forEach(m => {
        const metrics = calculateMonthSavings(m);
        cumulative += metrics.savings;
        list.push({
            id: m.id,
            name: m.name,
            savings: metrics.savings,
            cumulative: cumulative,
            isProjected: false,
            isInitial: false,
            incomes: m.incomes,
            expenses: m.expenses
        });
    });
    
    // 3. Projections
    const trendSaving = getTrendSavings();
    let lastMonthId = state.months.length > 0 ? state.months[state.months.length - 1].id : "2026-06";
    
    for (let i = 1; i <= state.predictionMonths; i++) {
        const next = getNextMonthLabel(lastMonthId);
        cumulative += trendSaving;
        list.push({
            id: next.id,
            name: next.name,
            savings: trendSaving,
            cumulative: cumulative,
            isProjected: true,
            isInitial: false
        });
        lastMonthId = next.id;
    }
    
    return list;
}

// ==========================================
// RENDER UI PANELS
// ==========================================

// Draw input fields for active month
function renderActiveMonthInputs() {
    const activeMonth = state.months.find(m => m.id === state.activeMonthId);
    if (!activeMonth) return;
    
    // Set Active Month Label
    document.getElementById("active-month-name").innerText = activeMonth.name;
    
    // Income List
    const incomeListContainer = document.getElementById("income-list");
    incomeListContainer.innerHTML = "";
    activeMonth.incomes.forEach((inc, index) => {
        const row = document.createElement("div");
        row.className = "item-row";
        row.innerHTML = `
            <input type="text" value="${inc.name}" data-type="income" data-index="${index}" data-field="name" placeholder="Income name">
            <input type="number" value="${inc.amount}" data-type="income" data-index="${index}" data-field="amount" min="0" placeholder="0">
            <button class="btn-delete" data-type="income" data-index="${index}">×</button>
        `;
        incomeListContainer.appendChild(row);
    });
    
    // Expense List
    const expenseListContainer = document.getElementById("expense-list");
    expenseListContainer.innerHTML = "";
    activeMonth.expenses.forEach((exp, index) => {
        const row = document.createElement("div");
        row.className = "item-row";
        row.innerHTML = `
            <input type="text" value="${exp.name}" data-type="expense" data-index="${index}" data-field="name" placeholder="Expense name">
            <input type="number" value="${exp.amount}" data-type="expense" data-index="${index}" data-field="amount" min="0" placeholder="0">
            <button class="btn-delete" data-type="expense" data-index="${index}">×</button>
        `;
        expenseListContainer.appendChild(row);
    });
    
    // Render Active Summary values
    const metrics = calculateMonthSavings(activeMonth);
    document.getElementById("active-total-income").innerText = formatCurrencyFull(metrics.income);
    document.getElementById("active-total-expenses").innerText = formatCurrencyFull(metrics.expenses);
    
    const savingEl = document.getElementById("active-net-saving");
    savingEl.innerText = formatCurrencyFull(metrics.savings);
    if (metrics.savings < 0) {
        savingEl.className = "mono text-red";
    } else {
        savingEl.className = "mono text-purple";
    }
}

// Render horizontal cards timeline
function renderTimeline() {
    const timelineContainer = document.getElementById("timeline-list");
    timelineContainer.innerHTML = "";
    
    const fullTimeline = compileTimelineData();
    
    // Render historical cards
    state.months.forEach(m => {
        const metrics = calculateMonthSavings(m);
        const card = document.createElement("div");
        card.className = `month-card ${m.id === state.activeMonthId ? 'active' : ''}`;
        card.dataset.id = m.id;
        
        card.innerHTML = `
            <div class="card-name">${m.name}</div>
            <div class="card-saving ${metrics.savings < 0 ? 'text-red' : 'text-blue'}">
                ${metrics.savings < 0 ? '' : '+'}${formatCurrencyShort(metrics.savings)}
            </div>
            <div class="card-meta">IN: ${formatCurrencyShort(metrics.income)}</div>
            <div class="card-meta">OUT: ${formatCurrencyShort(metrics.expenses)}</div>
        `;
        
        card.addEventListener('click', () => {
            state.activeMonthId = m.id;
            renderActiveMonthInputs();
            renderTimeline();
            drawChart();
        });
        
        timelineContainer.appendChild(card);
    });
    
    // Render prediction months (visual indicators)
    const trendSaving = getTrendSavings();
    let lastMonthId = state.months[state.months.length - 1].id;
    for (let i = 1; i <= state.predictionMonths; i++) {
        const next = getNextMonthLabel(lastMonthId);
        
        const card = document.createElement("div");
        card.className = "month-card projected";
        card.innerHTML = `
            <div class="card-name">${next.name}</div>
            <div class="card-saving text-purple">
                ~${formatCurrencyShort(trendSaving)}
            </div>
            <div class="card-meta">// FORECASTED</div>
            <div class="card-meta">TREND METHOD</div>
        `;
        
        timelineContainer.appendChild(card);
        lastMonthId = next.id;
    }
    
    // Scroll active card into view
    setTimeout(() => {
        const activeCard = timelineContainer.querySelector('.month-card.active');
        if (activeCard) {
            activeCard.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
    }, 100);
}

// Update the top stats dashboard banner
function updateTopStats(fullTimeline) {
    const initial = Number(state.initialBalance);
    
    // Historical current in-hand
    const historicalNodeCount = state.months.length + 1; // start + months
    const currentInHand = fullTimeline[historicalNodeCount - 1].cumulative;
    
    // Projected end of term
    const projectedEnd = fullTimeline[fullTimeline.length - 1].cumulative;
    
    // Lakh Milestones Reached (based on historical current)
    const milestonesCount = Math.floor(currentInHand / 100000);
    const milestoneText = milestonesCount > 0 
        ? `${milestonesCount} LAKH${milestonesCount > 1 ? 'S' : ''}` 
        : "NONE";
        
    document.getElementById("stat-start-balance").innerText = formatCurrencyShort(initial);
    document.getElementById("stat-current-balance").innerText = formatCurrencyShort(currentInHand);
    document.getElementById("stat-projected-balance").innerText = formatCurrencyShort(projectedEnd);
    document.getElementById("stat-milestones").innerText = milestoneText;
}

// ==========================================
// SVG CHART DRAWING ENGINE
// ==========================================

function drawChart() {
    const svg = document.getElementById("chart-svg");
    const container = document.getElementById("svg-container");
    
    // Clear previous drawing
    svg.innerHTML = "";
    
    // Get actual sizes
    const rect = container.getBoundingClientRect();
    const svgWidth = rect.width;
    const svgHeight = rect.height;
    
    // Apply width/height to SVG element
    svg.setAttribute("width", svgWidth);
    svg.setAttribute("height", svgHeight);
    
    const margin = { top: 40, bottom: 50, left: 80, right: 80 };
    const chartWidth = svgWidth - margin.left - margin.right;
    const chartHeight = svgHeight - margin.top - margin.bottom;
    
    if (chartWidth <= 0 || chartHeight <= 0) return;
    
    // Compile data points
    const points = compileTimelineData();
    updateTopStats(points); // Sync top stats banner
    
    const n = points.length;
    
    // 1. Calculate Scales
    const minVal = 0; // Standard bottom boundary is 0 for clear visualization
    const maxVal = Math.max(...points.map(p => p.cumulative));
    
    // Determine Y scale grid values
    // We want clean gridlines. We'll show gridlines at intervals of 1 Lakh, or custom steps if max is small.
    let yStep = 50000;
    if (maxVal > 1000000) { // > 10 Lakhs
        yStep = 200000;
    } else if (maxVal > 500000) { // > 5 Lakhs
        yStep = 100000;
    } else if (maxVal > 200000) { // > 2 Lakhs
        yStep = 50000;
    } else if (maxVal < 100000) {
        yStep = 20000;
    }
    
    const maxScaleVal = Math.max(100000, Math.ceil(maxVal / yStep) * yStep);
    
    // Mapping functions
    const getX = (index) => margin.left + (index / (n - 1)) * chartWidth;
    const getY = (val) => margin.top + chartHeight - ((val - minVal) / (maxScaleVal - minVal)) * chartHeight;
    
    // 2. Draw Gridlines & Y-Axis labels
    for (let val = minVal; val <= maxScaleVal; val += yStep) {
        const y = getY(val);
        const isLakh = val > 0 && val % 100000 === 0;
        
        // Draw gridline
        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", margin.left);
        line.setAttribute("y1", y);
        line.setAttribute("x2", margin.left + chartWidth);
        line.setAttribute("y2", y);
        line.setAttribute("class", isLakh ? "milestone-line" : "grid-line");
        svg.appendChild(line);
        
        // Y tick label
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", margin.left - 12);
        text.setAttribute("y", y + 4);
        text.setAttribute("class", "axis-text y-label");
        if (isLakh) {
            text.style.fill = "var(--neon-purple)";
            text.style.fontWeight = "700";
        }
        text.textContent = formatCurrencyShort(val);
        svg.appendChild(text);
    }
    
    // 3. Draw X-Axis Ticks & labels
    points.forEach((p, idx) => {
        const x = getX(idx);
        
        // X Tick line
        const tick = document.createElementNS("http://www.w3.org/2000/svg", "line");
        tick.setAttribute("x1", x);
        tick.setAttribute("y1", margin.top + chartHeight);
        tick.setAttribute("x2", x);
        tick.setAttribute("y2", margin.top + chartHeight + 6);
        tick.setAttribute("class", "grid-line");
        svg.appendChild(tick);
        
        // X label text
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", x);
        text.setAttribute("y", margin.top + chartHeight + 22);
        text.setAttribute("class", "axis-text x-label");
        if (p.isProjected) {
            text.style.fill = "var(--neon-purple)";
        }
        text.textContent = p.name;
        svg.appendChild(text);
    });
    
    // 4. Split data into historical vs projected paths
    const actualPoints = points.filter(p => !p.isProjected);
    const projectedPoints = points.filter(p => p.isProjected);
    
    // We append the last actual point to the projected list so they connect continuously
    if (actualPoints.length > 0) {
        projectedPoints.unshift(actualPoints[actualPoints.length - 1]);
    }
    
    // Draw Actual line
    if (actualPoints.length > 1) {
        let d = `M ${getX(0)} ${getY(actualPoints[0].cumulative)}`;
        for (let i = 1; i < actualPoints.length; i++) {
            const idx = i;
            d += ` L ${getX(idx)} ${getY(actualPoints[i].cumulative)}`;
        }
        
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        path.setAttribute("class", "line-actual");
        svg.appendChild(path);
    }
    
    // Draw Projected line
    if (projectedPoints.length > 1) {
        const startIdx = actualPoints.length - 1;
        let d = `M ${getX(startIdx)} ${getY(projectedPoints[0].cumulative)}`;
        for (let i = 1; i < projectedPoints.length; i++) {
            const idx = startIdx + i;
            d += ` L ${getX(idx)} ${getY(projectedPoints[i].cumulative)}`;
        }
        
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        path.setAttribute("class", "line-projected");
        svg.appendChild(path);
    }
    
    // 5. Intersecting Milestone Lakh Blips Math
    // Find where the line segment crosses multiples of 1L
    const milestones = [];
    for (let i = 0; i < points.length - 1; i++) {
        const p1 = points[i];
        const p2 = points[i+1];
        
        const v1 = p1.cumulative;
        const v2 = p2.cumulative;
        
        if (v1 === v2) continue;
        
        const minSeg = Math.min(v1, v2);
        const maxSeg = Math.max(v1, v2);
        
        // Find which Lakh boundaries fall in [minSeg, maxSeg]
        const firstLakh = Math.ceil(minSeg / 100000);
        const lastLakh = Math.floor(maxSeg / 100000);
        
        for (let k = firstLakh; k <= lastLakh; k++) {
            const boundary = k * 100000;
            if (boundary === 0) continue; // Skip starting zero boundary
            
            // Linear interpolation fraction
            const t = (boundary - v1) / (v2 - v1);
            
            // Interpolated coordinates
            const xBlip = getX(i) + t * (getX(i+1) - getX(i));
            const yBlip = getY(v1) + t * (getY(v2) - getY(v1));
            
            milestones.push({
                val: boundary,
                x: xBlip,
                y: yBlip,
                lakh: k,
                monthName: p2.name,
                isProjected: p2.isProjected
            });
        }
    }
    
    // Deduplicate milestones at the same boundary or coordinate
    const uniqueMilestones = [];
    milestones.forEach(m => {
        const duplicate = uniqueMilestones.find(um => Math.abs(um.x - m.x) < 2 && Math.abs(um.y - m.y) < 2);
        if (!duplicate) {
            uniqueMilestones.push(m);
        }
    });
    
    // Render milestone blips
    uniqueMilestones.forEach(m => {
        // SVG Group container for blip components
        const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
        
        // Solid core
        const core = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        core.setAttribute("cx", m.x);
        core.setAttribute("cy", m.y);
        core.setAttribute("class", "milestone-blip");
        group.appendChild(core);
        
        // Text tag flag
        const tagG = document.createElementNS("http://www.w3.org/2000/svg", "g");
        
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", m.x + 12);
        text.setAttribute("y", m.y + 4);
        text.style.fontFamily = "var(--font-heading)";
        text.style.fontSize = "10px";
        text.style.fontWeight = "700";
        text.style.fill = "#fff";
        text.textContent = `${m.lakh}L`;
        
        // Background box for tag
        const bgRect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        bgRect.setAttribute("x", m.x + 8);
        bgRect.setAttribute("y", m.y - 8);
        bgRect.setAttribute("width", 24 + (m.lakh.toString().length * 6));
        bgRect.setAttribute("height", 16);
        bgRect.setAttribute("fill", "var(--neon-purple)");
        bgRect.setAttribute("stroke", "#fff");
        bgRect.setAttribute("stroke-width", "1");
        
        tagG.appendChild(bgRect);
        tagG.appendChild(text);
        
        // Add interactive hover states to group
        group.addEventListener("mouseenter", (e) => {
            showTooltip(e, `
                <div class="tooltip-title">MILESTONE ACHIEVED</div>
                <div class="tooltip-row">
                    <span class="tooltip-label">Value:</span>
                    <span class="tooltip-value text-purple">${formatCurrencyFull(m.val)}</span>
                </div>
                <div class="tooltip-row">
                    <span class="tooltip-label">Timeline:</span>
                    <span class="tooltip-value">${m.monthName} ${m.isProjected ? '(Projected)' : '(Actual)'}</span>
                </div>
            `, m.x, m.y);
        });
        
        group.addEventListener("mouseleave", hideTooltip);
        
        group.appendChild(tagG);
        svg.appendChild(group);
    });
    
    // 6. Draw point markers (Interactive Nodes)
    points.forEach((p, idx) => {
        // Skip initial node (just start cash)
        if (p.isInitial) return;
        
        const x = getX(idx);
        const y = getY(p.cumulative);
        
        // Draw normal node
        const node = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        node.setAttribute("cx", x);
        node.setAttribute("cy", y);
        node.setAttribute("r", "4.5");
        
        const isCurrent = !p.isProjected && idx === (actualPoints.length - 1);
        
        if (isCurrent) {
            // Special pulsing node for current month
            const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
            
            const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            ring.setAttribute("cx", x);
            ring.setAttribute("cy", y);
            ring.setAttribute("class", "pulse-ring");
            group.appendChild(ring);
            
            const core = document.createElementNS("http://www.w3.org/2000/svg", "circle");
            core.setAttribute("cx", x);
            core.setAttribute("cy", y);
            core.setAttribute("class", "current-node-active");
            group.appendChild(core);
            
            group.addEventListener("mouseenter", (e) => {
                showTooltip(e, `
                    <div class="tooltip-title">CURRENT BALANCE</div>
                    <div class="tooltip-row">
                        <span class="tooltip-label">Month:</span>
                        <span class="tooltip-value">${p.name}</span>
                    </div>
                    <div class="tooltip-row">
                        <span class="tooltip-label">In-Hand:</span>
                        <span class="tooltip-value text-blue">${formatCurrencyFull(p.cumulative)}</span>
                    </div>
                    <div class="tooltip-row">
                        <span class="tooltip-label">Month Saving:</span>
                        <span class="tooltip-value">${p.savings < 0 ? '' : '+'}${formatCurrencyFull(p.savings)}</span>
                    </div>
                `, x, y);
            });
            group.addEventListener("mouseleave", hideTooltip);
            svg.appendChild(group);
            
        } else {
            // Normal historical or projected nodes
            node.setAttribute("class", p.isProjected ? "data-node projected-node" : "data-node");
            
            node.addEventListener("mouseenter", (e) => {
                const title = p.isProjected ? "PROJECTED STATE" : "HISTORICAL STATE";
                const colorClass = p.isProjected ? "text-purple" : "text-blue";
                showTooltip(e, `
                    <div class="tooltip-title">${title}</div>
                    <div class="tooltip-row">
                        <span class="tooltip-label">Month:</span>
                        <span class="tooltip-value">${p.name}</span>
                    </div>
                    <div class="tooltip-row">
                        <span class="tooltip-label">Cumulative:</span>
                        <span class="tooltip-value ${colorClass}">${formatCurrencyFull(p.cumulative)}</span>
                    </div>
                    <div class="tooltip-row">
                        <span class="tooltip-label">Savings Rate:</span>
                        <span class="tooltip-value">${p.savings < 0 ? '' : '+'}${formatCurrencyFull(p.savings)}</span>
                    </div>
                `, x, y);
            });
            node.addEventListener("mouseleave", hideTooltip);
            svg.appendChild(node);
        }
    });
}

// Tooltip helpers
function showTooltip(event, content, targetX, targetY) {
    const tooltip = document.getElementById("chart-tooltip");
    tooltip.innerHTML = content;
    tooltip.style.display = "block";
    
    // Position tooltip 15px above and 15px to the right of target SVG point
    // We convert SVG coordinate space to container space
    const tooltipWidth = tooltip.offsetWidth;
    const tooltipHeight = tooltip.offsetHeight;
    
    tooltip.style.left = `${targetX - (tooltipWidth / 2)}px`;
    tooltip.style.top = `${targetY - tooltipHeight - 16}px`;
}

function hideTooltip() {
    const tooltip = document.getElementById("chart-tooltip");
    tooltip.style.display = "none";
}

// ==========================================
// EVENT LISTENERS & ACTIVE UPDATES
// ==========================================

// Setup listener functions
function setupEventListeners() {
    // 1. Initial Balance Input
    document.getElementById("initial-balance").addEventListener("input", (e) => {
        state.initialBalance = Number(e.target.value) || 0;
        drawChart();
    });
    
    // 2. Forecast Range Slider
    const rangeSlider = document.getElementById("prediction-months");
    const rangeVal = document.getElementById("prediction-months-val");
    rangeSlider.addEventListener("input", (e) => {
        state.predictionMonths = Number(e.target.value);
        rangeVal.innerText = `${state.predictionMonths}m`;
        renderTimeline();
        drawChart();
    });
    
    // 3. Trend Selector Dropdown
    document.getElementById("trend-method").addEventListener("change", (e) => {
        state.trendMethod = e.target.value;
        renderTimeline();
        drawChart();
    });
    
    // 4. Dynamic Income Source Add
    document.getElementById("btn-add-income").addEventListener("click", () => {
        const activeMonth = state.months.find(m => m.id === state.activeMonthId);
        if (activeMonth) {
            activeMonth.incomes.push({ name: "Source", amount: 20000 });
            renderActiveMonthInputs();
            renderTimeline();
            drawChart();
        }
    });
    
    // 5. Dynamic Expense Add
    document.getElementById("btn-add-expense").addEventListener("click", () => {
        const activeMonth = state.months.find(m => m.id === state.activeMonthId);
        if (activeMonth) {
            activeMonth.expenses.push({ name: "Bill", amount: 5000 });
            renderActiveMonthInputs();
            renderTimeline();
            drawChart();
        }
    });
    
    // 6. Dynamic Inputs modification & row deletions (Delegated Event Listeners)
    const activeSection = document.querySelector(".sidebar-scroll");
    
    // Field Editing Changes (using change or input event)
    activeSection.addEventListener("input", (e) => {
        if (e.target.tagName !== "INPUT" || e.target.type === "range") return;
        
        const type = e.target.dataset.type; // 'income' or 'expense'
        const index = parseInt(e.target.dataset.index, 10);
        const field = e.target.dataset.field; // 'name' or 'amount'
        
        const activeMonth = state.months.find(m => m.id === state.activeMonthId);
        if (!activeMonth) return;
        
        if (type === "income") {
            const item = activeMonth.incomes[index];
            if (field === "name") item.name = e.target.value;
            if (field === "amount") item.amount = Number(e.target.value) || 0;
        } else if (type === "expense") {
            const item = activeMonth.expenses[index];
            if (field === "name") item.name = e.target.value;
            if (field === "amount") item.amount = Number(e.target.value) || 0;
        }
        
        // Recalculate and update graph dynamically
        const metrics = calculateMonthSavings(activeMonth);
        document.getElementById("active-total-income").innerText = formatCurrencyFull(metrics.income);
        document.getElementById("active-total-expenses").innerText = formatCurrencyFull(metrics.expenses);
        
        const savingEl = document.getElementById("active-net-saving");
        savingEl.innerText = formatCurrencyFull(metrics.savings);
        if (metrics.savings < 0) {
            savingEl.className = "mono text-red";
        } else {
            savingEl.className = "mono text-purple";
        }
        
        renderTimeline();
        drawChart();
    });
    
    // Dynamic deletes
    activeSection.addEventListener("click", (e) => {
        if (!e.target.classList.contains("btn-delete")) return;
        
        const type = e.target.dataset.type;
        const index = parseInt(e.target.dataset.index, 10);
        
        const activeMonth = state.months.find(m => m.id === state.activeMonthId);
        if (!activeMonth) return;
        
        if (type === "income") {
            activeMonth.incomes.splice(index, 1);
        } else if (type === "expense") {
            activeMonth.expenses.splice(index, 1);
        }
        
        renderActiveMonthInputs();
        renderTimeline();
        drawChart();
    });
    
    // 7. Add Historical Month Button in Timeline
    document.getElementById("btn-add-month").addEventListener("click", () => {
        const lastMonth = state.months[state.months.length - 1];
        const next = getNextMonthLabel(lastMonth.id);
        
        // Copy structure of previous month (convenient template replication)
        const copiedIncomes = lastMonth.incomes.map(item => ({ ...item }));
        const copiedExpenses = lastMonth.expenses.map(item => ({ ...item }));
        
        state.months.push({
            id: next.id,
            name: next.name,
            incomes: copiedIncomes,
            expenses: copiedExpenses
        });
        
        // Set new month as active
        state.activeMonthId = next.id;
        
        renderActiveMonthInputs();
        renderTimeline();
        drawChart();
    });
    
    // 8. Handle window resizing to keep SVG graph scale responsive
    window.addEventListener("resize", drawChart);
}

// ==========================================
// INITIALIZATION
// ==========================================

function init() {
    renderActiveMonthInputs();
    renderTimeline();
    setupEventListeners();
    
    // Short deferment to ensure layout completion before calculating SVG bounding rectangles
    setTimeout(drawChart, 200);
}

document.addEventListener("DOMContentLoaded", init);
