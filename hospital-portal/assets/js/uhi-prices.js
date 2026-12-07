/* ========================================
   UHI PRICES — STANDALONE VIEWER
   Auto-fetches uhi_prices.json
   ======================================== */

// ========================================
// CONFIGURATION
// ========================================
const FILE_NAME = '../../data/uhi_prices.json';

// ========================================
// GLOBAL VARIABLES
// ========================================
let allItems = [];
let filteredItems = [];
let currentPage = 1;
let itemsPerPage = 20;
let sortColumn = null;
let sortDirection = 'asc';
let columnDefinitions = [];
let currentPopupTableColumns = [];
let tableStats = {
    totalItems: 0,
    filteredItems: 0,
    restrictedItems: 0,
    minPrice: null,
    maxPrice: null
};

// ========================================
// LOOKUP TABLES (UHI-only — no scheme dropdown needed)
// ========================================
const itemTypes = {
    1: "Registration/Consultation Charges",
    2: "Inpatient Charges",
    3: "Medicine and Consumables",
    4: "Surgical Charges",
    5: "Diagnostic Examinations",
    6: "Procedural Charges",
    7: "Other Charges",
    8: "Major Surgeries",
    9: "Specialized Surgeries",
    10: "Specialized Procedures",
    11: "Cardiac Services",
    12: "Optical Services",
    13: "Physio and Occupational Services",
    14: "Evacuation Services",
    15: "Medical Appliance",
    16: "Renal Services",
    17: "Oncology Services",
    18: "Implant Services"
};

// ========================================
// HELPER FUNCTIONS
// ========================================
function showNotification(message, type = 'info', duration = 3000) {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.style.display = 'block';
    setTimeout(() => {
        notification.style.display = 'none';
    }, duration);
}

function formatCurrency(amount) {
    if (amount == null || isNaN(amount)) return 'N/A';
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(amount);
}

function formatBoolean(value) {
    if (value === true || value === 1 || value === 'true' || value === 'True') return 'Yes';
    if (value === false || value === 0 || value === 'false' || value === 'False') return 'No';
    return 'N/A';
}

function getItemType(typeId) {
    return itemTypes[typeId] || '';
}

function getColumnDisplayName(columnName) {
    const nameMap = {
        'ItemCode': 'Item Code',
        'PriceCode': 'Price Code',
        'ItemTypeID': 'Item Type',
        'ItemName': 'Item Name',
        'Strength': 'Strength',
        'Dosage': 'Dosage',
        'PackageID': 'Package ID',
        'UnitPrice': 'Unit Price',
        'IsRestricted': 'Restricted',
        'IsOverTheCounter': 'OTC',
        'MaximumQuantity': 'Max Qty',
        'MaximumQuantityOutPatient': 'Max Qty (OP)',
        'MaximumQuantityInPatient': 'Max Qty (IP)',
        'HasCoPayment': 'Co-payment',
        'Action': 'Action'
    };
    return nameMap[columnName] || columnName.replace(/([A-Z])/g, ' $1').trim();
}

// ========================================
// COLUMN CONFIGURATIONS (UHI only)
// ========================================
const mainTableColumns = [
    'ItemCode', 'ItemTypeID', 'ItemName', 'Strength', 'Dosage',
    'UnitPrice', 'IsRestricted', 'Action'
];

const popupTableColumns = [
    'PackageID', 'PriceCode', 'IsOverTheCounter', 'MaximumQuantity',
    'MaximumQuantityOutPatient', 'MaximumQuantityInPatient', 'HasCoPayment'
];

// ========================================
// AUTO-LOAD DATA
// ========================================
async function autoLoadData(fileName) {
    const loadingOverlay = document.getElementById('loading-overlay');
    const emptyState = document.getElementById('empty-state');
    const controls = document.getElementById('controls');
    const itemsTable = document.getElementById('items-table');
    const statsInfo = document.getElementById('stats-info');
    const fileInfoDiv = document.getElementById('file-info');

    if (loadingOverlay) loadingOverlay.style.display = 'flex';

    const startTime = Date.now();

    try {
        const response = await fetch(fileName);
        if (!response.ok) throw new Error(`HTTP ${response.status}: File not found`);

        const content = await response.text();
        let data;
        if (content.trim().startsWith('[')) {
            data = JSON.parse(content);
        } else if (content.trim().startsWith('{')) {
            data = [JSON.parse(content)];
        } else {
            const lines = content.split('\n').filter(line => line.trim());
            data = lines.map(line => JSON.parse(line.trim()));
        }

        const endTime = Date.now();

        allItems = data;
        filteredItems = [...data];

        document.getElementById('file-name').textContent = fileName;
        document.getElementById('file-size').textContent = `${(content.length / 1024).toFixed(2)} KB`;
        document.getElementById('item-count').textContent = data.length;
        document.getElementById('load-time').textContent = `${endTime - startTime}ms`;
        fileInfoDiv.style.display = 'flex';

        emptyState.style.display = 'none';
        controls.style.display = 'flex';
        itemsTable.style.display = 'table';
        statsInfo.style.display = 'block';

        initializeColumns(data);
        renderTableHeader();
        calculateStats();
        renderTable();

        showNotification(`Loaded ${data.length} UHI items (${endTime - startTime}ms)`, 'success');

    } catch (error) {
        console.error('Load error:', error);
        emptyState.style.display = 'flex';
        emptyState.innerHTML = `
            <div class="empty-state-icon">📁❌</div>
            <h3>Data Not Found</h3>
            <p>Could not load: ${fileName}</p>
            <p style="font-size: 12px; color: #666; margin-top: 10px;">
                Expected location: ../../data/uhi_prices.json
            </p>
            <button id="retry-load-btn" style="margin-top: 20px;">
                <i class="fas fa-sync-alt"></i> Retry
            </button>
        `;

        const retryBtn = document.getElementById('retry-load-btn');
        if (retryBtn) retryBtn.onclick = () => autoLoadData(fileName);

        controls.style.display = 'none';
        itemsTable.style.display = 'none';
        statsInfo.style.display = 'none';
        fileInfoDiv.style.display = 'none';

        showNotification(`Failed to load ${fileName}`, 'error');
    } finally {
        if (loadingOverlay) loadingOverlay.style.display = 'none';
    }
}

// ========================================
// INITIALIZE COLUMNS
// ========================================
function initializeColumns(data) {
    if (data.length === 0) return;

    columnDefinitions = mainTableColumns.map(key => ({
        key: key,
        displayName: getColumnDisplayName(key),
        type: typeof data[0][key]
    }));

    currentPopupTableColumns = popupTableColumns;

    const filterSelect = document.getElementById('column-filter');
    filterSelect.innerHTML = '<option value="">Filter by Column</option>';

    columnDefinitions.forEach(col => {
        if (col.key !== 'Action') {
            const option = document.createElement('option');
            option.value = col.key;
            option.textContent = col.displayName;
            filterSelect.appendChild(option);
        }
    });
}

function updateFilterInput() {
    const columnFilter = document.getElementById('column-filter');
    const filterValue = document.getElementById('filter-value');
    const selectedValue = columnFilter.value;

    filterValue.style.display = 'none';

    if (selectedValue) {
        filterValue.style.display = 'block';
        filterValue.placeholder = `Filter ${columnFilter.options[columnFilter.selectedIndex].text}...`;
        filterValue.focus();
    }
}

// ========================================
// TABLE RENDERING
// ========================================
function renderTableHeader() {
    const header = document.getElementById('table-header');
    header.innerHTML = '';
    const row = document.createElement('tr');

    columnDefinitions.forEach(col => {
        const th = document.createElement('th');
        th.textContent = col.displayName;
        th.setAttribute('data-column', col.key);

        if (col.key !== 'Action') {
            th.className = 'sortable';
            if (sortColumn === col.key) {
                th.classList.add(sortDirection === 'asc' ? 'sorted-asc' : 'sorted-desc');
            }
            th.addEventListener('click', () => sortTable(col.key));
        }
        row.appendChild(th);
    });
    header.appendChild(row);
}

function renderTable() {
    const tbody = document.getElementById('table-body');
    const loadingOverlay = document.getElementById('loading-overlay');

    loadingOverlay.style.display = 'flex';

    setTimeout(() => {
        tbody.innerHTML = '';
        const totalItems = filteredItems.length;
        const effectiveItemsPerPage = itemsPerPage === Infinity ? totalItems : itemsPerPage;
        const start = (currentPage - 1) * effectiveItemsPerPage;
        const end = start + effectiveItemsPerPage;
        const pageItems = filteredItems.slice(start, end);

        if (pageItems.length === 0) {
            tbody.innerHTML = `<tr><td colspan="${columnDefinitions.length}" style="text-align: center; padding: 60px;">
                <div style="font-size: 48px; margin-bottom: 20px;">🔍</div>
                <h3>No Matching Items Found</h3>
                <p>Try adjusting your search or filter criteria</p>
            </td></tr>`;
            updatePagination();
            loadingOverlay.style.display = 'none';
            return;
        }

        pageItems.forEach((item, index) => {
            const row = document.createElement('tr');
            if (item.IsRestricted) row.classList.add('restricted');

            columnDefinitions.forEach(col => {
                const td = document.createElement('td');
                let value = item[col.key];

                if (col.key === 'UnitPrice') {
                    td.className = 'price-cell';
                    value = formatCurrency(value);
                } else if (col.key === 'ItemCode') {
                    td.className = 'code-cell';
                } else if (col.key === 'ItemName') {
                    td.className = 'item-name';
                } else if (col.key === 'Strength') {
                    td.className = 'item-name';
                } else if (col.key === 'ItemTypeID') {
                    const typeName = getItemType(value);
                    value = typeName ? `${value}<br><small>${typeName}</small>` : value;
                } else if (col.key === 'Action') {
                    value = `<button class="view-more-btn" data-index="${start + index}">View More</button>`;
                } else if (col.key === 'IsRestricted') {
                    value = item.IsRestricted ? '<span class="restricted-badge">Restricted</span>' : 'No';
                } else if (typeof value === 'boolean') {
                    td.className = 'boolean-cell';
                    value = formatBoolean(value);
                    td.classList.add(value === 'Yes' ? 'boolean-true' : 'boolean-false');
                }

                td.innerHTML = value == null || value === '' ? 'N/A' : value;
                row.appendChild(td);
            });
            tbody.appendChild(row);
        });

        attachViewMoreListeners();
        updatePagination();
        loadingOverlay.style.display = 'none';
    }, 50);
}

function sortTable(column) {
    if (sortColumn === column) {
        sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        sortColumn = column;
        sortDirection = 'asc';
    }

    filteredItems.sort((a, b) => {
        let aVal = a[column] ?? '';
        let bVal = b[column] ?? '';

        if (aVal === '' && bVal === '') return 0;
        if (aVal === '') return 1;
        if (bVal === '') return -1;

        const aNum = parseFloat(aVal);
        const bNum = parseFloat(bVal);
        if (!isNaN(aNum) && !isNaN(bNum)) {
            return sortDirection === 'asc' ? aNum - bNum : bNum - aNum;
        }

        if (typeof aVal === 'boolean' && typeof bVal === 'boolean') {
            return sortDirection === 'asc' ? (aVal === bVal ? 0 : aVal ? -1 : 1) : (aVal === bVal ? 0 : aVal ? 1 : -1);
        }

        aVal = String(aVal).toLowerCase();
        bVal = String(bVal).toLowerCase();
        return sortDirection === 'asc' ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    });

    renderTableHeader();
    renderTable();
}

function updatePagination() {
    const pagination = document.getElementById('pagination');
    const totalItems = filteredItems.length;
    const effectiveItemsPerPage = itemsPerPage === Infinity ? totalItems : itemsPerPage;
    const totalPages = Math.ceil(totalItems / effectiveItemsPerPage);

    if (itemsPerPage === Infinity || totalPages <= 1) {
        pagination.style.display = 'none';
        return;
    }

    pagination.style.display = 'flex';

    let html = `
        <button id="first-page" ${currentPage === 1 ? 'disabled' : ''}>««</button>
        <button id="prev-page" ${currentPage === 1 ? 'disabled' : ''}>«</button>
    `;

    const maxVisible = 7;
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);

    if (end - start + 1 < maxVisible) start = Math.max(1, end - maxVisible + 1);

    if (start > 1) {
        html += `<button class="page-btn" data-page="1">1</button>`;
        if (start > 2) html += `<span>...</span>`;
    }

    for (let i = start; i <= end; i++) {
        html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
    }

    if (end < totalPages) {
        if (end < totalPages - 1) html += `<span>...</span>`;
        html += `<button class="page-btn" data-page="${totalPages}">${totalPages}</button>`;
    }

    html += `
        <button id="next-page" ${currentPage === totalPages ? 'disabled' : ''}>»</button>
        <button id="last-page" ${currentPage === totalPages ? 'disabled' : ''}>»»</button>
        <div class="page-info">Page ${currentPage} of ${totalPages} | ${totalItems} items</div>
    `;

    pagination.innerHTML = html;

    document.getElementById('first-page')?.addEventListener('click', () => { if (currentPage > 1) { currentPage = 1; renderTable(); } });
    document.getElementById('prev-page')?.addEventListener('click', () => { if (currentPage > 1) { currentPage--; renderTable(); } });
    document.getElementById('next-page')?.addEventListener('click', () => { if (currentPage < totalPages) { currentPage++; renderTable(); } });
    document.getElementById('last-page')?.addEventListener('click', () => { if (currentPage < totalPages) { currentPage = totalPages; renderTable(); } });
    document.querySelectorAll('.page-btn').forEach(btn => {
        btn.addEventListener('click', () => { currentPage = parseInt(btn.dataset.page); renderTable(); });
    });
}

// ========================================
// FILTERING
// ========================================
function filterItems() {
    const search = document.getElementById('search-input').value.toLowerCase();
    const column = document.getElementById('column-filter').value;
    const filterValue = document.getElementById('filter-value').value.toLowerCase();

    filteredItems = allItems.filter(item => {
        if (search) {
            const matches = Object.values(item).some(val => val != null && String(val).toLowerCase().includes(search));
            if (!matches) return false;
        }
        if (column && filterValue) {
            const itemValue = item[column];
            if (itemValue == null) return false;
            if (!String(itemValue).toLowerCase().includes(filterValue)) return false;
        }
        return true;
    });
    currentPage = 1;
    calculateStats();
    renderTable();
}

function resetFilters() {
    document.getElementById('search-input').value = '';
    document.getElementById('column-filter').value = '';
    document.getElementById('filter-value').value = '';
    document.getElementById('filter-value').style.display = 'none';
    document.getElementById('pageSize').value = '20';

    filteredItems = [...allItems];
    currentPage = 1;
    itemsPerPage = 20;
    sortColumn = null;
    sortDirection = 'asc';

    calculateStats();
    renderTableHeader();
    renderTable();
    showNotification('All filters have been reset', 'info');
}

function calculateStats() {
    tableStats.totalItems = allItems.length;
    tableStats.filteredItems = filteredItems.length;
    tableStats.restrictedItems = filteredItems.filter(item => item.IsRestricted).length;

    const prices = filteredItems
        .map(item => parseFloat(item.UnitPrice))
        .filter(price => !isNaN(price));

    if (prices.length > 0) {
        tableStats.minPrice = Math.min(...prices);
        tableStats.maxPrice = Math.max(...prices);
    } else {
        tableStats.minPrice = tableStats.maxPrice = null;
    }
    updateStatsDisplay();
}

function updateStatsDisplay() {
    const filterStats = document.getElementById('filter-stats');
    const restrictedCount = document.getElementById('restricted-count');
    const priceRange = document.getElementById('price-range');

    filterStats.textContent = `Showing ${tableStats.filteredItems} of ${tableStats.totalItems} items`;
    restrictedCount.textContent = `${tableStats.restrictedItems} restricted items`;

    if (tableStats.minPrice !== null && tableStats.maxPrice !== null) {
        priceRange.textContent = `Price range: ${formatCurrency(tableStats.minPrice)} - ${formatCurrency(tableStats.maxPrice)}`;
    } else {
        priceRange.textContent = 'Price range: N/A';
    }
}

// ========================================
// POPUP DETAILS
// ========================================
function showPopupDetails(item) {
    const moreDetails = document.getElementById('more-details');
    const popHeader = document.getElementById('pop-header');
    const popBody = document.getElementById('pop-body');
    const popupClose = document.querySelector('.popup-close');

    popHeader.innerHTML = '';
    popBody.innerHTML = '';

    const headerRow = document.createElement('tr');
    currentPopupTableColumns.forEach(col => {
        const th = document.createElement('th');
        th.textContent = getColumnDisplayName(col);
        headerRow.appendChild(th);
    });
    popHeader.appendChild(headerRow);

    const dataRow = document.createElement('tr');
    currentPopupTableColumns.forEach(col => {
        const td = document.createElement('td');
        let value = item[col];
        if (col === 'IsOverTheCounter' || col === 'HasCoPayment') {
            td.className = 'boolean-cell';
            value = formatBoolean(value);
            td.classList.add(value === 'Yes' ? 'boolean-true' : 'boolean-false');
        } else if (col === 'MaximumQuantity' || col === 'MaximumQuantityOutPatient' || col === 'MaximumQuantityInPatient') {
            td.style.textAlign = 'center';
            td.style.fontWeight = 'bold';
        } else if (col === 'PackageID' || col === 'PriceCode') {
            td.className = 'code-cell';
        }
        if (typeof value === 'boolean') value = formatBoolean(value);
        td.innerHTML = value == null || value === '' ? 'N/A' : value;
        dataRow.appendChild(td);
    });
    popBody.appendChild(dataRow);
    moreDetails.classList.add('active');

    const closePopup = () => {
        moreDetails.classList.remove('active');
        document.removeEventListener('keydown', handleEscape);
    };
    popupClose.addEventListener('click', closePopup, { once: true });
    moreDetails.addEventListener('click', (e) => { if (e.target === moreDetails) closePopup(); }, { once: true });
    const handleEscape = (e) => { if (e.key === 'Escape') closePopup(); };
    document.addEventListener('keydown', handleEscape);
}

function attachViewMoreListeners() {
    document.querySelectorAll('.view-more-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const itemIndex = parseInt(btn.dataset.index);
            const start = (currentPage - 1) * itemsPerPage;
            const pageItems = filteredItems.slice(start, start + itemsPerPage);
            showPopupDetails(pageItems[itemIndex - start]);
            e.stopPropagation();
        });
    });
}

// ========================================
// INITIALIZE APP
// ========================================
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('search-input');
    const resetFiltersBtn = document.getElementById('reset-filters');
    const columnFilter = document.getElementById('column-filter');
    const filterValue = document.getElementById('filter-value');
    const pageSizeSelect = document.getElementById('pageSize');

    if (searchInput) searchInput.addEventListener('input', filterItems);
    if (resetFiltersBtn) resetFiltersBtn.addEventListener('click', resetFilters);
    if (columnFilter) columnFilter.addEventListener('change', () => { updateFilterInput(); filterItems(); });
    if (filterValue) filterValue.addEventListener('input', filterItems);
    if (pageSizeSelect) {
        pageSizeSelect.addEventListener('change', function() {
            itemsPerPage = this.value === 'ALL' ? Infinity : parseInt(this.value);
            currentPage = 1;
            renderTable();
        });
    }

    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
            e.preventDefault();
            if (searchInput) searchInput.focus();
        }
        if (e.key === 'Escape') {
            if (searchInput) searchInput.value = '';
            filterItems();
        }
    });

    // Auto-load UHI data
    setTimeout(() => {
        autoLoadData(FILE_NAME);
    }, 300);
});