// ========== CONFIGURATION ==========
const FILE_NAMES = {
    price_package: '../../data/NHIF_ZHSF_price_list (new).json',
    guidelines: '../../data/nhif-guidelines.json'
};

// ========== GLOBAL VARIABLES ==========
let currentFileType = null;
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

// ========== LOOKUP TABLES ==========
const benefitSchemes = {
    1001: "Standard NHIF Benefit Scheme",
    1002: "Ngorongoro Benefit Scheme",
    1003: "Serengeti Benefit Scheme",
    1004: "Toto Afya Kadi Benefit Scheme",
    1005: "Student Benefit Scheme",
    1006: "Najali Benefit Scheme",
    1007: "Wekeza Benefit Scheme",
    1008: "Timiza Benefit Scheme",
    1009: "NSSF Benefit Scheme",
    1010: "TRA Benefit Scheme",
    1011: "Tarangire Benefit Scheme",
    1012: "Mikumi Benefit Scheme",
    1013: "Tanzanite Benefit Scheme",
    1014: "Essential Benefit Scheme (UHI)",
    1099: "Tourist Benefit Scheme (CHAN)",
    2001: "Bunge Health Insurance Scheme",
    3001: "BoT Health Insurance Scheme",
    4001: "Option One",
    5001: "Option Two",
    6001: "Option Three",
    7001: "CRDB Health Insurance Scheme",
    8001: "NMB Health Insurance Scheme",
    9001: "DCB Health Insurance Scheme",
    10001: "WVT Health Insurance Scheme",
    10002: "PSSF Benefit Scheme",
    10003: "Umoja Afya Benefit Scheme",
    10004: "PCCB Benefit Scheme"
};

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

// ========== HELPER FUNCTIONS ==========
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

function getSchemeName(schemeId) {
    return benefitSchemes[schemeId] || '';
}

function getItemType(typeId) {
    return itemTypes[typeId] || '';
}

function getColumnDisplayName(columnName, fileType = currentFileType) {
    const nameMap = {
        'ItemCode': 'Item Code',
        'PriceCode': 'Price Code',
        'ItemTypeID': 'Item Type',
        'ItemName': 'Item Name',
        'Strength': 'Strength',
        'Dosage': 'Dosage',
        'PackageID': 'Package ID',
        'SchemeID': 'Scheme ID',
        'UnitPrice': 'Unit Price',
        'IsRestricted': 'Restricted',
        'IsOverTheCounter': 'OTC',
        'MaximumQuantity': 'Max Qty',
        'MaximumQuantityOutPatient': 'Max Qty (OP)',
        'MaximumQuantityInPatient': 'Max Qty (IP)',
        'HasCoPayment': 'Co-payment',
        'Action': 'Action',
        'VisitTypeID': 'Visit Type ID',
        'VisitTypeName': 'Visit Type Name',
        'RequiredInput': 'Required Input',
        'Alias': 'Alias',
        'RequiresRemarks': 'Requires Remarks',
        'RequiresReferralNo': 'Requires Referral No',
        'HasConsultationCharges': 'Has Consultation Charges',
        'Description': 'Description'
    };
    return nameMap[columnName] || columnName.replace(/([A-Z])/g, ' $1').trim();
}

// ========== COLUMN CONFIGURATIONS ==========
function getColumnConfigs(fileType) {
    if (fileType === 'price_package') {
        return {
            mainTableColumns: [
                'ItemCode', 'ItemTypeID', 'ItemName', 'Strength', 'Dosage',
                'UnitPrice', 'SchemeID', 'IsRestricted', 'Action'
            ],
            popupTableColumns: [
                'PackageID', 'PriceCode', 'IsOverTheCounter', 'MaximumQuantity',
                'MaximumQuantityOutPatient', 'MaximumQuantityInPatient', 'HasCoPayment'
            ]
        };
    } else if (fileType === 'guidelines') {
        return {
            mainTableColumns: [
                'VisitTypeID', 'VisitTypeName', 'RequiredInput', 'Alias',
                'RequiresRemarks', 'RequiresReferralNo', 'HasConsultationCharges',
                'Description', 'Action'
            ],
            popupTableColumns: []
        };
    }
    return { mainTableColumns: [], popupTableColumns: [] };
}

// ========== AUTO-LOAD DATA ==========
async function autoLoadData(fileType, fileName) {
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
        currentFileType = fileType;
        
        document.getElementById('file-name').textContent = fileName;
        document.getElementById('file-size').textContent = `${(content.length / 1024).toFixed(2)} KB`;
        document.getElementById('item-count').textContent = data.length;
        document.getElementById('load-time').textContent = `${endTime - startTime}ms`;
        fileInfoDiv.style.display = 'flex';
        
        emptyState.style.display = 'none';
        controls.style.display = 'flex';
        itemsTable.style.display = 'table';
        statsInfo.style.display = 'block';
        
        initializeColumns(data, fileType);
        renderTableHeader();
        calculateStats();
        renderTable();
        loadItemTypes(fileType);
        
        showNotification(`Loaded ${data.length} items (${endTime - startTime}ms)`, 'success');
        
    } catch (error) {
        console.error('Load error:', error);
        emptyState.style.display = 'flex';
        emptyState.innerHTML = `
            <div class="empty-state-icon">📁❌</div>
            <h3>Data Not Found</h3>
            <p>Could not load: ${fileName}</p>
            <p style="font-size: 12px; color: #666; margin-top: 10px;">
                Expected location: ./${fileName}
            </p>
            <button id="retry-load-btn" style="margin-top: 20px;">
                <i class="fas fa-sync-alt"></i> Retry
            </button>
        `;
        
        const retryBtn = document.getElementById('retry-load-btn');
        if (retryBtn) retryBtn.onclick = () => autoLoadData(fileType, fileName);
        
        controls.style.display = 'none';
        itemsTable.style.display = 'none';
        statsInfo.style.display = 'none';
        fileInfoDiv.style.display = 'none';
        
        showNotification(`Failed to load ${fileName}: File not found`, 'error');
    } finally {
        if (loadingOverlay) loadingOverlay.style.display = 'none';
    }
}

// ========== TAB SWITCHING ==========
function switchTab(tabId) {
    const priceBtn = document.querySelector('[data-tab="price"]');
    const guidelinesBtn = document.querySelector('[data-tab="guidelines"]');
    const currentActive = document.querySelector('.tab-btn.active');
    const currentTab = currentActive ? currentActive.getAttribute('data-tab') : null;
    
    if (currentTab === tabId) return;
    
    if (tabId === 'price') {
        priceBtn?.classList.add('active');
        guidelinesBtn?.classList.remove('active');
        autoLoadData('price_package', FILE_NAMES.price_package);
    } else {
        guidelinesBtn?.classList.add('active');
        priceBtn?.classList.remove('active');
        autoLoadData('guidelines', FILE_NAMES.guidelines);
    }
}

// ========== TAB DETECTION FROM URL HASH ==========
function checkUrlForTab() {
    const hash = window.location.hash;
    
    if (hash.includes('tab=price')) {
        const priceTab = document.querySelector('[data-tab="price"]');
        const guidelinesTab = document.querySelector('[data-tab="guidelines"]');
        priceTab?.classList.add('active');
        guidelinesTab?.classList.remove('active');
        autoLoadData('price_package', FILE_NAMES.price_package);
    } else if (hash.includes('tab=guidelines')) {
        const guidelinesTab = document.querySelector('[data-tab="guidelines"]');
        const priceTab = document.querySelector('[data-tab="price"]');
        guidelinesTab?.classList.add('active');
        priceTab?.classList.remove('active');
        autoLoadData('guidelines', FILE_NAMES.guidelines);
    }
}

// ========== INITIALIZE COLUMNS ==========
function initializeColumns(data, fileType) {
    if (data.length === 0) return;
    
    const configs = getColumnConfigs(fileType);
    const columnsToUse = configs.mainTableColumns;
    currentPopupTableColumns = configs.popupTableColumns || [];
    
    columnDefinitions = columnsToUse.map(key => ({
        key: key,
        displayName: getColumnDisplayName(key, fileType),
        type: typeof data[0][key]
    }));
    
    const filterSelect = document.getElementById('column-filter');
    filterSelect.innerHTML = '<option value="">Filter by Column</option>';
    
    if (fileType === 'price_package') {
        const schemeOption = document.createElement('option');
        schemeOption.value = '__scheme__';
        schemeOption.textContent = 'Benefit Schemes';
        filterSelect.appendChild(schemeOption);
    }
    
    columnDefinitions.forEach(col => {
        if (col.key !== 'Action' && col.key !== 'ItemTypeID') {
            const option = document.createElement('option');
            option.value = col.key;
            option.textContent = col.displayName;
            filterSelect.appendChild(option);
        }
    });
    
    if (fileType === 'price_package') populateSchemeDropdown();
    populateItemTypeDropdown(fileType);
     filterSelect.refresh?.();
}
function populateItemTypeDropdown(fileType) {
    const select = document.getElementById('item-type-filter');
    select.innerHTML = '<option value="">All Item Types</option>';
    Object.entries(itemTypes).forEach(([id, name]) => select.add(new Option(`${id} - ${name}`, id)));
    select.refresh?.();
    // Visit Types have no item type, so hide the filter there
    if (select.wrapper) select.wrapper.style.display = fileType === 'price_package' ? 'inline-block' : 'none';
}

function populateSchemeDropdown() {
    const schemeValue = document.getElementById('scheme-value');
    schemeValue.innerHTML = '<option value="">Select Benefit Scheme...</option>';
    
    const uniqueSchemes = [...new Set(allItems.map(item => item.SchemeID))]
        .filter(schemeId => schemeId != null)
        .sort((a, b) => a - b);
    
    uniqueSchemes.forEach(schemeId => {
        const option = document.createElement('option');
        option.value = schemeId;
        const schemeName = getSchemeName(schemeId);
        option.textContent = schemeName ? `${schemeId} - ${schemeName}` : schemeId;
        schemeValue.appendChild(option);
    });
    schemeValue.refresh?.();
}

function updateFilterInput() {
    const columnFilter = document.getElementById('column-filter');
    const filterValue = document.getElementById('filter-value');
    const schemeValue = document.getElementById('scheme-value');
    const selectedValue = columnFilter.value;
    
    filterValue.style.display = 'none';
    schemeValue.wrapper.style.display = 'none';
    
    if (selectedValue === '__scheme__') {
        schemeValue.wrapper.style.display = 'inline-block';
        schemeValue.wrapper.querySelector('input').focus();
    } else if (selectedValue) {
        filterValue.style.display = 'block';
        filterValue.placeholder = `Filter ${columnFilter.options[columnFilter.selectedIndex].text}...`;
        filterValue.focus();
    }
}

// ========== TABLE RENDERING ==========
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
                } else if (col.key === 'SchemeID') {
                    const schemeName = getSchemeName(value);
                    value = schemeName ? `${value}<br><small>${schemeName}</small>` : value;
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

// ========== FILTERING ==========
function filterItems() {
    const search = document.getElementById('search-input').value.toLowerCase();
    const column = document.getElementById('column-filter').value;
    const filterValue = document.getElementById('filter-value').value.toLowerCase();
    const schemeValue = document.getElementById('scheme-value').value;
    const itemType = currentFileType === 'price_package'
    ? document.getElementById('item-type-filter').value : '';
    
    filteredItems = allItems.filter(item => {
        if (itemType && String(item.ItemTypeID) !== itemType) return false;
        if (search) {
            const matches = Object.values(item).some(val => val != null && String(val).toLowerCase().includes(search));
            if (!matches) return false;
        }
        if (column && column !== '__scheme__' && filterValue) {
            const itemValue = item[column];
            if (itemValue == null) return false;
            if (!String(itemValue).toLowerCase().includes(filterValue)) return false;
        }
        if (column === '__scheme__' && schemeValue) {
            if (String(item.SchemeID) !== schemeValue) return false;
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
    document.getElementById('scheme-value').value = '';
    document.getElementById('item-type-filter').value = '';
    ['item-type-filter', 'column-filter'].forEach(id => document.getElementById(id).refresh?.());
    const scheme = document.getElementById('scheme-value');
    scheme.wrapper.style.display = 'none';
    scheme.refresh?.();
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
    
    if (currentFileType === 'price_package') {
        tableStats.restrictedItems = filteredItems.filter(item => item.IsRestricted).length;
        const prices = filteredItems.map(item => parseFloat(item.UnitPrice)).filter(price => !isNaN(price));
        if (prices.length > 0) {
            tableStats.minPrice = Math.min(...prices);
            tableStats.maxPrice = Math.max(...prices);
        } else {
            tableStats.minPrice = tableStats.maxPrice = null;
        }
    } else {
        tableStats.restrictedItems = 0;
        tableStats.minPrice = tableStats.maxPrice = null;
    }
    updateStatsDisplay();
}

function updateStatsDisplay() {
    const filterStats = document.getElementById('filter-stats');
    const restrictedCount = document.getElementById('restricted-count');
    const priceRange = document.getElementById('price-range');
    
    filterStats.textContent = `Showing ${tableStats.filteredItems} of ${tableStats.totalItems} items`;
    
    if (currentFileType === 'price_package') {
        restrictedCount.textContent = `${tableStats.restrictedItems} restricted items`;
        if (tableStats.minPrice !== null && tableStats.maxPrice !== null) {
            priceRange.textContent = `Price range: ${formatCurrency(tableStats.minPrice)} - ${formatCurrency(tableStats.maxPrice)}`;
        } else {
            priceRange.textContent = 'Price range: N/A';
        }
    } else {
        restrictedCount.textContent = '';
        priceRange.textContent = '';
    }
}

// ========== POPUP DETAILS ==========
function showPopupDetails(item) {
    const moreDetails = document.getElementById('more-details');
    const popHeader = document.getElementById('pop-header');
    const popBody = document.getElementById('pop-body');
    const popupClose = document.querySelector('.popup-close');
    
    popHeader.innerHTML = '';
    popBody.innerHTML = '';
    
    if (currentPopupTableColumns.length === 0) {
        const messageRow = document.createElement('tr');
        const messageCell = document.createElement('td');
        messageCell.colSpan = 1;
        messageCell.style.textAlign = 'center';
        messageCell.style.padding = '40px';
        messageCell.innerHTML = '<div style="font-size: 20px; margin-bottom: 10px;">ℹ️</div><div>No additional details available</div>';
        messageRow.appendChild(messageCell);
        popBody.appendChild(messageRow);
        moreDetails.classList.add('active');
        
        const closePopup = () => {
            moreDetails.classList.remove('active');
            document.removeEventListener('keydown', handleEscape);
        };
        popupClose.addEventListener('click', closePopup, { once: true });
        moreDetails.addEventListener('click', (e) => { if (e.target === moreDetails) closePopup(); }, { once: true });
        const handleEscape = (e) => { if (e.key === 'Escape') closePopup(); };
        document.addEventListener('keydown', handleEscape);
        return;
    }
    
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

// ========== EXPORT FUNCTIONS ==========
function showExportModal() {
    document.getElementById('export-modal').classList.add('active');
}

function hideExportModal() {
    document.getElementById('export-modal').classList.remove('active');
}

function exportAsPDF() {
    if (filteredItems.length === 0) {
        showNotification('No data to export', 'error');
        hideExportModal();
        return;
    }
    
    const printWindow = window.open('', '_blank');
    const fileTypeName = currentFileType === 'price_package' ? 'NHIF Price Package' : 'Visit Types';
    const now = new Date();
    
    let printHTML = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${fileTypeName}</title>
    <style>
        body { font-family: 'Segoe UI', sans-serif; margin: 20px; }
        h1 { color: #2c3e50; border-bottom: 2px solid #3498db; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th { background-color: #2c3e50; color: white; padding: 10px; border: 1px solid #1a252f; }
        td { padding: 8px; border: 1px solid #ddd; }
        .price-cell { text-align: right; color: #27ae60; font-weight: bold; }
        .restricted-badge { background-color: #e74c3c; color: white; padding: 2px 6px; border-radius: 10px; }
        .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #7f8c8d; }
    </style></head><body>
    <h1>Hospital Service Portal</h1>
    <p><strong>Report:</strong> ${fileTypeName} | <strong>Generated:</strong> ${now.toLocaleString()} | <strong>Total:</strong> ${filteredItems.length} items</p>
    <table><thead><tr>`;
    
    columnDefinitions.forEach(col => {
        if (col.key !== 'Action') printHTML += `<th>${col.displayName}</th>`;
    });
    printHTML += `</tr></thead><tbody>`;
    
    filteredItems.forEach(item => {
        printHTML += `<tr>`;
        columnDefinitions.forEach(col => {
            if (col.key !== 'Action') {
                let value = item[col.key];
                if (col.key === 'UnitPrice') printHTML += `<td class="price-cell">${formatCurrency(value)}</td>`;
                else if (col.key === 'IsRestricted') printHTML += `<td>${value ? '<span class="restricted-badge">Restricted</span>' : 'No'}</td>`;
                else printHTML += `<td>${value != null && value !== '' ? value : 'N/A'}</td>`;
            }
        });
        printHTML += `</tr>`;
    });
    
    printHTML += `</tbody></table><div class="footer"><p>Hospital Service Portal | Generated on ${now.toLocaleString()}</p></div></body></html>`;
    
    printWindow.document.write(printHTML);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    hideExportModal();
    showNotification('PDF export initiated - use browser print dialog to save', 'success');
}


function exportAsJSON() {
    if (filteredItems.length === 0) {
        showNotification('No data to export', 'error');
        hideExportModal();
        return;
    }
    
    const fileTypeName = currentFileType === 'price_package' ? 'NHIF_Price_Package' : 'guidelines';
    const now = new Date();
    const timestamp = now.toISOString().slice(0, 19).replace(/:/g, '-');
    
    // Prepare data for export
    let exportData = [];
    
    if (currentFileType === 'price_package') {
        // For price package, export ALL fields exactly as they are
        exportData = filteredItems.map(item => ({
            ItemCode: item.ItemCode || null,
            PriceCode: item.PriceCode || null,
            ItemTypeID: item.ItemTypeID || null,
            ItemName: item.ItemName || null,
            Strength: item.Strength || null,
            Dosage: item.Dosage || null,
            PackageID: item.PackageID || null,
            SchemeID: item.SchemeID || null,
            UnitPrice: item.UnitPrice || null,
            IsRestricted: item.IsRestricted || false,
            IsOverTheCounter: item.IsOverTheCounter || 0,
            MaximumQuantity: item.MaximumQuantity || null,
            MaximumQuantityOutPatient: item.MaximumQuantityOutPatient || null,
            MaximumQuantityInPatient: item.MaximumQuantityInPatient || null,
            HasCoPayment: item.HasCoPayment || false
        }));
    } else if (currentFileType === 'guidelines') {
        // For visit types, export all fields
        exportData = filteredItems.map(item => ({
            VisitTypeID: item.VisitTypeID || null,
            VisitTypeName: item.VisitTypeName || null,
            RequiredInput: item.RequiredInput || null,
            Alias: item.Alias || null,
            RequiresRemarks: item.RequiresRemarks || false,
            RequiresReferralNo: item.RequiresReferralNo || false,
            HasConsultationCharges: item.HasConsultationCharges || false,
            Description: item.Description || null,
            EffectiveDate: item.EffectiveDate || null
        }));
    }
    
    // Create JSON string with pretty formatting (2 spaces indentation)
    const jsonContent = JSON.stringify(exportData, null, 2);
    
    // Create and download file
    const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileTypeName}_${timestamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    hideExportModal();
    showNotification(`Exported ${filteredItems.length} items to JSON file`, 'success');
}


// ========== INITIALIZE APP ==========
document.addEventListener('DOMContentLoaded', () => {
    // Tab event listeners
    const priceTab = document.querySelector('[data-tab="price"]');
    const guidelinesTab = document.querySelector('[data-tab="guidelines"]');
    const refreshBtn = document.getElementById('refresh-data');
    
    if (priceTab) priceTab.addEventListener('click', () => switchTab('price'));
    if (guidelinesTab) guidelinesTab.addEventListener('click', () => switchTab('guidelines'));
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            const activeTab = document.querySelector('.tab-btn.active');
            if (activeTab) {
                const tabId = activeTab.getAttribute('data-tab');
                if (tabId === 'price') autoLoadData('price_package', FILE_NAMES.price_package);
                else autoLoadData('guidelines', FILE_NAMES.guidelines);
            }
        });
    }
    
    // Control event listeners
    const searchInput = document.getElementById('search-input');
    const resetFiltersBtn = document.getElementById('reset-filters');
    const columnFilter = document.getElementById('column-filter');
    const filterValue = document.getElementById('filter-value');
    const schemeValue = document.getElementById('scheme-value');
    const pageSizeSelect = document.getElementById('pageSize');
    const exportBtn = document.getElementById('export-pdf');
    const exportCloseBtn = document.getElementById('export-close-btn');
    const pdfOption = document.getElementById('export-pdf-option');
    const txtOption = document.getElementById('export-txt-option');
    const jsonOption = document.getElementById('export-json-option');
    const exportModal = document.getElementById('export-modal');
    const itemTypeFilter = document.getElementById('item-type-filter');
            makeSearchable(itemTypeFilter);
            makeSearchable(columnFilter);
    const schemeDropdown = document.getElementById('scheme-value');
            makeSearchable(schemeDropdown);
            schemeDropdown.wrapper.style.display = 'none';   // hidden until "Benefit Scheme" is chosen
            itemTypeFilter.addEventListener('change', filterItems);
    
    if (searchInput) searchInput.addEventListener('input', filterItems);
    if (resetFiltersBtn) resetFiltersBtn.addEventListener('click', resetFilters);
    if (columnFilter) columnFilter.addEventListener('change', () => { updateFilterInput(); filterItems(); });
    if (filterValue) filterValue.addEventListener('input', filterItems);
    if (schemeValue) schemeValue.addEventListener('change', filterItems);
    if (pageSizeSelect) {
        pageSizeSelect.addEventListener('change', function() {
            itemsPerPage = this.value === 'ALL' ? Infinity : parseInt(this.value);
            currentPage = 1;
            renderTable();
        });
    }
    
    // Export functionality
    if (exportBtn) exportBtn.addEventListener('click', showExportModal);
    if (exportCloseBtn) exportCloseBtn.addEventListener('click', hideExportModal);
    if (pdfOption) pdfOption.addEventListener('click', exportAsPDF);
    if (txtOption) txtOption.addEventListener('click', exportAsTXT);
    if (jsonOption) jsonOption.addEventListener('click', exportAsJSON);
    if (exportModal) {
        exportModal.addEventListener('click', (e) => {
            if (e.target === exportModal) hideExportModal();
        });
    }
    
    // Keyboard shortcuts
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
    
    // Check URL hash and load initial data
    checkUrlForTab();
    
    // Auto-load Price Package if no tab specified
    if (!window.location.hash.includes('tab=')) {
        setTimeout(() => {
            autoLoadData('price_package', FILE_NAMES.price_package);
        }, 500);
    }
});
async function loadItemTypes(fileType) {
    const show = fileType === 'guidelines';
    const section = document.getElementById('item-types-section');
    document.getElementById('visit-types-title').style.display = show ? 'block' : 'none';
    section.style.display = show ? 'block' : 'none';
    if (!show) return;

    const columns = ['ItemTypeID', 'TypeName', 'Alias', 'ItemGroup', 'Available',
                     'CreatedBy', 'DateCreated', 'LastModifiedBy', 'LastModified'];
    const table = document.getElementById('item-types-table');
    try {
        const response = await fetch('../../data/item-types.json');
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const rows = await response.json();

        table.tHead.replaceChildren();
        table.tBodies[0].replaceChildren();

        const header = table.tHead.insertRow();
        columns.forEach(col => {
            const th = document.createElement('th');
            th.textContent = col;
            header.appendChild(th);
        });

        rows.forEach(item => {
            const tr = table.tBodies[0].insertRow();
            columns.forEach(col => {
                let value = item[col] ?? '-';
                if (typeof value === 'boolean') value = value ? 'Yes' : 'No';
                else if (col.startsWith('Date') || col === 'LastModified') value = String(value).split('T')[0];
                tr.insertCell().textContent = value;
            });
        });
        // Show 9 rows; the rest scroll
        const tenth = table.tBodies[0].rows[9];
        document.getElementById('item-types-scroll').style.maxHeight = tenth
            ? `${tenth.getBoundingClientRect().top - table.getBoundingClientRect().top}px`
            : 'none';
    } catch (error) {
        console.error('Item types failed to load:', error);
        showNotification('Could not load item types', 'error');
    }
}