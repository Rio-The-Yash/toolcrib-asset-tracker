const API_URL = 'http://localhost:5000/api';

// State management
let cameraActive = false;
let scanningActive = false;
let scanInterval = null;
let stream = null;
let scanLog = [];

// DOM Elements
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const cameraToggle = document.getElementById('cameraToggle');
const scanToggle = document.getElementById('scanToggle');
const scanIntervalInput = document.getElementById('scanInterval');
const cameraOffMessage = document.getElementById('cameraOffMessage');

// ===== SIDEBAR NAVIGATION =====
const hamburgerBtn = document.getElementById('hamburgerBtn');
const sidebar = document.getElementById('sidebar');
const closeSidebar = document.getElementById('closeSidebar');
const navLinks = document.querySelectorAll('.nav-link');
const viewContainers = document.querySelectorAll('.view-container');

// Admin session token
let adminToken = localStorage.getItem('adminToken') || null;

hamburgerBtn.addEventListener('click', () => {
    sidebar.classList.toggle('open');
    document.body.classList.toggle('sidebar-open');
});

closeSidebar.addEventListener('click', () => {
    sidebar.classList.remove('open');
    document.body.classList.remove('sidebar-open');
});

navLinks.forEach(link => {
    link.addEventListener('click', async (e) => {
        e.preventDefault();
        const view = link.dataset.view;
        
        // Check if trying to access admin
        if (view === 'admin') {
            const isAuthenticated = await verifyAdminSession();
            
            if (!isAuthenticated) {
                // Show login modal
                showAdminLoginModal();
                return;
            }
        }

        // Update active nav link
        navLinks.forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        
        // Show selected view
        viewContainers.forEach(v => v.classList.remove('active'));
        document.getElementById(`${view}View`).classList.add('active');
        
        // Close sidebar on mobile
        sidebar.classList.remove('open');
        document.body.classList.remove('sidebar-open');
        
        // Load data for specific views
        if (view === 'reports') {
            loadReports();
        }

        if (view === 'admin') {
            loadAdminData();
        }
    });
});

// ===== TAB SWITCHING =====
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.dataset.tab;
        
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        btn.classList.add('active');
        document.getElementById(tabName).classList.add('active');
        
        if (tabName === 'items') {
            loadItems();
        } else if (tabName === 'users') {
            loadUsers();
        } else if (tabName === 'checkout') {
            loadUsersForCheckout();
        }
    });
});

// ===== CAMERA MANAGEMENT =====
cameraToggle.addEventListener('click', async () => {
    if (cameraActive) {
        stopCamera();
    } else {
        await startCamera();
    }
});

async function startCamera() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: 'environment', width: 640, height: 480 } 
        });
        video.srcObject = stream;
        cameraActive = true;
        
        cameraToggle.classList.remove('off');
        cameraToggle.classList.add('on');
        cameraToggle.querySelector('.camera-status').textContent = 'ON';
        cameraOffMessage.classList.add('hidden');
        scanToggle.disabled = false;
        
        showResult('scanResult', 'Camera turned ON', true);
    } catch (err) {
        showResult('scanResult', 'Camera access denied: ' + err.message, false);
    }
}

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        video.srcObject = null;
        stream = null;
    }
    
    cameraActive = false;
    cameraToggle.classList.remove('on');
    cameraToggle.classList.add('off');
    cameraToggle.querySelector('.camera-status').textContent = 'OFF';
    cameraOffMessage.classList.remove('hidden');
    
    // Stop scanning if active
    if (scanningActive) {
        stopScanning();
    }
    
    scanToggle.disabled = true;
    showResult('scanResult', 'Camera turned OFF', true);
}

// ===== SCANNING MANAGEMENT =====
scanToggle.addEventListener('click', () => {
    if (scanningActive) {
        stopScanning();
    } else {
        startScanning();
    }
});

function startScanning() {
    if (!cameraActive) {
        showResult('scanResult', 'Please turn on the camera first', false);
        return;
    }
    
    const interval = parseInt(scanIntervalInput.value) * 1000;
    scanningActive = true;
    scanToggle.querySelector('#scanBtnText').textContent = 'Stop Scanning';
    scanToggle.style.background = '#dc3545';
    
    // Immediate first scan
    performScan();
    
    // Set up interval scanning
    scanInterval = setInterval(performScan, interval);
    
    showResult('scanResult', `Auto-scanning started (every ${scanIntervalInput.value}s)`, true);
}

function stopScanning() {
    if (scanInterval) {
        clearInterval(scanInterval);
        scanInterval = null;
    }
    
    scanningActive = false;
    scanToggle.querySelector('#scanBtnText').textContent = 'Start Scanning';
    scanToggle.style.background = '#667eea';
    
    showResult('scanResult', 'Scanning stopped', true);
}

async function performScan() {
    const ctx = canvas.getContext('2d');
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);
    
    canvas.toBlob(async (blob) => {
        const formData = new FormData();
        formData.append('image', blob, 'frame.jpg');
        
        try {
            const response = await fetch(`${API_URL}/decode`, {
                method: 'POST',
                body: formData
            });
            
            const data = await response.json();
            
            if (data.barcodes && data.barcodes.length > 0) {
                const barcode = data.barcodes[0].data;
                showResult('scanResult', `✅ Scanned: ${barcode}`, true);
                
                // Show last scanned
                const lastScanned = document.getElementById('lastScanned');
                lastScanned.textContent = `Last scanned: ${barcode} at ${new Date().toLocaleTimeString()}`;
                lastScanned.classList.add('show');
                
                // Auto-fill checkout field
                document.getElementById('checkoutBarcode').value = barcode;
                
                // Log scan
                logScan(barcode);
            }
        } catch (err) {
            console.error('Scan error:', err);
        }
    }, 'image/jpeg');
}

function logScan(barcode) {
    scanLog.push({
        barcode: barcode,
        timestamp: new Date(),
        type: 'scan'
    });
}

// ===== CHECKOUT =====
async function loadUsersForCheckout() {
    const select = document.getElementById('checkoutUser');
    const users = await fetchAPI('/users');
    
    select.innerHTML = '<option value="">Select User</option>';
    users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.employeeId;
        option.textContent = `${user.name} (${user.employeeId})`;
        select.appendChild(option);
    });
}

document.getElementById('checkoutBtn').addEventListener('click', async () => {
    const barcode = document.getElementById('checkoutBarcode').value;
    const employeeId = document.getElementById('checkoutUser').value;
    let dueDays = parseInt(document.getElementById('dueDays').value);
    const notes = document.getElementById('checkoutNotes').value;
    
    // Validate due days
    if (dueDays < 1) {
        showResult('checkoutResult', 'Due days must be at least 1', false);
        document.getElementById('dueDays').value = 1;
        return;
    }
    
    if (!barcode || !employeeId) {
        showResult('checkoutResult', 'Please enter barcode and select user', false);
        return;
    }
    
    try {
        const data = await fetchAPI('/transactions/checkout', 'POST', {
            barcode, employeeId, dueDays, notes
        });
        
        showResult('checkoutResult', data.message, true);
        document.getElementById('checkoutBarcode').value = '';
        document.getElementById('checkoutNotes').value = '';
        
        // Log transaction
        scanLog.push({
            barcode: barcode,
            userId: employeeId,
            timestamp: new Date(),
            type: 'checkout'
        });
    } catch (err) {
        showResult('checkoutResult', err.message, false);
    }
});

// Prevent negative due days
document.getElementById('dueDays').addEventListener('input', (e) => {
    if (parseInt(e.target.value) < 1) {
        e.target.value = 1;
    }
});

// ===== CHECKIN =====
document.getElementById('checkinBtn').addEventListener('click', async () => {
    const barcode = document.getElementById('checkinBarcode').value;
    const notes = document.getElementById('checkinNotes').value;
    
    if (!barcode) {
        showResult('checkinResult', 'Please enter barcode', false);
        return;
    }
    
    try {
        const data = await fetchAPI('/transactions/checkin', 'POST', { barcode, notes });
        showResult('checkinResult', data.message, true);
        document.getElementById('checkinBarcode').value = '';
        document.getElementById('checkinNotes').value = '';
        
        // Log transaction
        scanLog.push({
            barcode: barcode,
            timestamp: new Date(),
            type: 'checkin'
        });
    } catch (err) {
        showResult('checkinResult', err.message, false);
    }
});

// ===== ITEMS MANAGEMENT =====
let currentEditingItem = null;

async function loadItems(query = '') {
    const endpoint = query ? `/items?q=${encodeURIComponent(query)}` : '/items';
    const items = await fetchAPI(endpoint);
    const container = document.getElementById('itemsList');
    
    container.innerHTML = items.map(item => `
        <div class="item-card ${item.status}">
            <div class="item-info">
                <h3>${item.name}</h3>
                <p><strong>Barcode:</strong> ${item.barcode}</p>
                <p><strong>Category:</strong> ${item.category || 'N/A'}</p>
                <p><strong>Status:</strong> <span style="text-transform: capitalize;">${item.status}</span></p>
                <p><strong>Location:</strong> ${item.location || 'N/A'}</p>
            </div>
            <div class="item-actions">
                <button class="edit-btn" onclick="editItem('${item._id}')">Edit</button>
            </div>
        </div>
    `).join('');
}

// Search items
document.getElementById('searchItems').addEventListener('input', (e) => {
    loadItems(e.target.value);
});

// Add item button
document.getElementById('addItemBtn').addEventListener('click', () => {
    openItemModal();
});

function openItemModal(itemId = null) {
    currentEditingItem = itemId;
    const modal = document.getElementById('itemModal');
    const title = document.getElementById('itemModalTitle');
    const deleteBtn = document.getElementById('deleteItemBtn');
    
    if (itemId) {
        title.textContent = 'Edit Item';
        deleteBtn.style.display = 'inline-block';
        loadItemData(itemId);
    } else {
        title.textContent = 'Add Item';
        deleteBtn.style.display = 'none';
        document.getElementById('itemForm').reset();
    }
    
    modal.classList.add('show');
}

async function loadItemData(itemId) {
    const items = await fetchAPI('/items');
    const item = items.find(i => i._id === itemId);
    
    if (item) {
        document.getElementById('itemId').value = item._id;
        document.getElementById('itemBarcode').value = item.barcode;
        document.getElementById('itemName').value = item.name;
        document.getElementById('itemCategory').value = item.category || '';
        document.getElementById('itemSerial').value = item.serial || '';
        document.getElementById('itemLocation').value = item.location || '';
        document.getElementById('itemStatus').value = item.status;
    }
}

window.editItem = function(itemId) {
    openItemModal(itemId);
};

// Close modals
document.querySelectorAll('.close-modal, .cancel-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.modal').forEach(modal => {
            modal.classList.remove('show');
        });
    });
});

// Item form submit
document.getElementById('itemForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const itemData = {
        barcode: document.getElementById('itemBarcode').value,
        name: document.getElementById('itemName').value,
        category: document.getElementById('itemCategory').value,
        serial: document.getElementById('itemSerial').value,
        location: document.getElementById('itemLocation').value,
        status: document.getElementById('itemStatus').value
    };
    
    try {
        if (currentEditingItem) {
            await fetchAPI(`/items/${currentEditingItem}`, 'PUT', itemData);
            alert('Item updated successfully');
        } else {
            await fetchAPI('/items', 'POST', itemData);
            alert('Item added successfully');
        }
        
        document.getElementById('itemModal').classList.remove('show');
        loadItems();
    } catch (err) {
        alert('Error: ' + err.message);
    }
});

// Delete item
document.getElementById('deleteItemBtn').addEventListener('click', async () => {
    if (!confirm('Are you sure you want to delete this item?')) return;
    
    try {
        await fetchAPI(`/items/${currentEditingItem}`, 'DELETE');
        alert('Item deleted successfully');
        document.getElementById('itemModal').classList.remove('show');
        loadItems();
    } catch (err) {
        alert('Error: ' + err.message);
    }
});

// ===== USERS MANAGEMENT =====
let currentEditingUser = null;

async function loadUsers() {
    const users = await fetchAPI('/users');
    const container = document.getElementById('usersList');
    
    container.innerHTML = users.map(user => `
        <div class="user-card">
            <div class="user-info">
                <h3>${user.name}</h3>
                <p><strong>ID:</strong> ${user.employeeId}</p>
                <p><strong>Role:</strong> ${user.role}</p>
                <p><strong>Quota:</strong> ${user.quota}</p>
                <p><strong>Status:</strong> ${user.active ? 'Active' : 'Inactive'}</p>
            </div>
            <div class="user-actions">
                <button class="edit-btn" onclick="editUser('${user._id}')">Edit</button>
            </div>
        </div>
    `).join('');
}

document.getElementById('addUserBtn').addEventListener('click', () => {
    openUserModal();
});

function openUserModal(userId = null) {
    currentEditingUser = userId;
    const modal = document.getElementById('userModal');
    const title = document.getElementById('userModalTitle');
    const deleteBtn = document.getElementById('deleteUserBtn');
    
    if (userId) {
        title.textContent = 'Edit User';
        deleteBtn.style.display = 'inline-block';
        loadUserData(userId);
    } else {
        title.textContent = 'Add User';
        deleteBtn.style.display = 'none';
        document.getElementById('userForm').reset();
        document.getElementById('userActive').checked = true;
    }
    
    modal.classList.add('show');
}

async function loadUserData(userId) {
    const users = await fetchAPI('/users');
    const user = users.find(u => u._id === userId);
    
    if (user) {
        document.getElementById('userId').value = user._id;
        document.getElementById('userEmployeeId').value = user.employeeId;
        document.getElementById('userName').value = user.name;
        document.getElementById('userRole').value = user.role;
        document.getElementById('userQuota').value = user.quota;
        document.getElementById('userActive').checked = user.active;
    }
}

window.editUser = function(userId) {
    openUserModal(userId);
};

document.getElementById('userForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const userData = {
        employeeId: document.getElementById('userEmployeeId').value,
        name: document.getElementById('userName').value,
        role: document.getElementById('userRole').value,
        quota: parseInt(document.getElementById('userQuota').value),
        active: document.getElementById('userActive').checked
    };
    
    try {
        if (currentEditingUser) {
            await fetchAPI(`/users/${currentEditingUser}`, 'PUT', userData);
            alert('User updated successfully');
        } else {
            await fetchAPI('/users', 'POST', userData);
            alert('User added successfully');
        }
        
        document.getElementById('userModal').classList.remove('show');
        loadUsers();
    } catch (err) {
        alert('Error: ' + err.message);
    }
});

document.getElementById('deleteUserBtn').addEventListener('click', async () => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    
    try {
        await fetchAPI(`/users/${currentEditingUser}`, 'DELETE');
        alert('User deleted successfully');
        document.getElementById('userModal').classList.remove('show');
        loadUsers();
    } catch (err) {
        alert('Error: ' + err.message);
    }
});

// ===== REPORTS =====
document.querySelectorAll('.report-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const reportType = btn.dataset.report;
        
        document.querySelectorAll('.report-tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.report-content').forEach(c => c.classList.remove('active'));
        
        btn.classList.add('active');
        document.getElementById(`${reportType}Report`).classList.add('active');
    });
});

document.getElementById('refreshReports').addEventListener('click', loadReports);

async function loadReports() {
    await loadTransactions();
    await loadScanLogs();
    await loadOverdueItems();
}

async function loadTransactions() {
    const transactions = await fetchAPI('/transactions');
    const container = document.getElementById('transactionsList');
    
    if (transactions.length === 0) {
        container.innerHTML = '<p style="padding: 20px; text-align: center; color: #666;">No transactions yet</p>';
        return;
    }
    
    container.innerHTML = transactions.map(t => {
        const date = new Date(t.ts).toLocaleString();
        return `
            <div class="report-item ${t.type}">
                <h4>${t.type === 'checkout' ? '✅ Check Out' : '↩️ Check In'}</h4>
                <p><strong>Item:</strong> ${t.itemId}</p>
                ${t.userId ? `<p><strong>User:</strong> ${t.userId}</p>` : ''}
                <p><strong>Time:</strong> ${date}</p>
                ${t.dueDate ? `<p><strong>Due:</strong> ${new Date(t.dueDate).toLocaleDateString()}</p>` : ''}
                ${t.notes ? `<p><strong>Notes:</strong> ${t.notes}</p>` : ''}
            </div>
        `;
    }).join('');
}

function loadScanLogs() {
    const container = document.getElementById('scansList');
    
    if (scanLog.length === 0) {
        container.innerHTML = '<p style="padding: 20px; text-align: center; color: #666;">No scans recorded yet</p>';
        return;
    }
    
    container.innerHTML = scanLog.slice().reverse().map(scan => {
        return `
            <div class="report-item scan">
                <h4>📷 Barcode Scan</h4>
                <p><strong>Barcode:</strong> ${scan.barcode}</p>
                <p><strong>Time:</strong> ${scan.timestamp.toLocaleString()}</p>
                <p><strong>Type:</strong> ${scan.type}</p>
            </div>
        `;
    }).join('');
}

async function loadOverdueItems() {
    const overdueItems = await fetchAPI('/reports/overdue');
    const container = document.getElementById('overdueList');
    
    if (overdueItems.length === 0) {
        container.innerHTML = '<p style="padding: 20px; text-align: center; color: #28a745;">✅ No overdue items!</p>';
        return;
    }
    
    container.innerHTML = overdueItems.map(item => {
        const dueDate = new Date(item.dueDate);
        const daysOverdue = Math.floor((new Date() - dueDate) / (1000 * 60 * 60 * 24));
        
        return `
            <div class="report-item overdue">
                <h4>⚠️ Overdue Item</h4>
                <p><strong>Item:</strong> ${item.itemId}</p>
                <p><strong>User:</strong> ${item.userId}</p>
                <p><strong>Due Date:</strong> ${dueDate.toLocaleDateString()}</p>
                <p><strong>Days Overdue:</strong> <span style="color: #dc3545; font-weight: bold;">${daysOverdue}</span></p>
            </div>
        `;
    }).join('');
}

// CSV Export
document.getElementById('downloadCSV').addEventListener('click', async () => {
    try {
        const transactions = await fetchAPI('/transactions');
        
        // Create CSV content
        let csv = 'Type,Item,User,Timestamp,Due Date,Notes\n';
        
        transactions.forEach(t => {
            const date = new Date(t.ts).toISOString();
            const dueDate = t.dueDate ? new Date(t.dueDate).toISOString() : '';
            const notes = (t.notes || '').replace(/,/g, ';');
            
            csv += `${t.type},${t.itemId},${t.userId || ''},${date},${dueDate},${notes}\n`;
        });
        
        // Add scan logs
        csv += '\nScan Logs\n';
        csv += 'Barcode,Timestamp,Type\n';
        
        scanLog.forEach(scan => {
            const date = scan.timestamp.toISOString();
            csv += `${scan.barcode},${date},${scan.type}\n`;
        });
        
        // Download
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `toolcrib-report-${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
        window.URL.revokeObjectURL(url);
        
        alert('CSV report downloaded successfully!');
    } catch (err) {
        alert('Error generating CSV: ' + err.message);
    }
});

// ===== HELPER FUNCTIONS =====
async function fetchAPI(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };
    // Add admin token if endpoint is admin route
    if (endpoint.startsWith('/admin/') && adminToken) {
        options.headers['Authorization'] = adminToken;
    }
    if (body) options.body = JSON.stringify(body);
    
    const response = await fetch(`${API_URL}${endpoint}`, options);
    const data = await response.json();
    
    if (!response.ok) {
        throw new Error(data.error || 'Request failed');
    }
    
    return data;
}

function showResult(elementId, message, isSuccess) {
    const element = document.getElementById(elementId);
    element.textContent = message;
    element.className = `result-box ${isSuccess ? 'success' : 'error'}`;
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        element.style.display = 'none';
    }, 5000);
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    // Camera starts OFF
    cameraOffMessage.classList.remove('hidden');
    scanToggle.disabled = true;
});

// ===== ADMIN AUTHENTICATION =====
function showAdminLoginModal() {
    const modal = document.getElementById('adminLoginModal');
    modal.classList.add('show');
    document.getElementById('adminUsername').focus();
}

function hideAdminLoginModal() {
    const modal = document.getElementById('adminLoginModal');
    modal.classList.remove('show');
    document.getElementById('adminLoginForm').reset();
    document.getElementById('loginError').style.display = 'none';
}

async function verifyAdminSession() {
    if (!adminToken) return false;
    
    try {
        const response = await fetch(`${API_URL}/admin/verify`, {
            headers: {
                'Authorization': adminToken
            }
        });
        
        if (response.ok) {
            return true;
        } else {
            // Session expired or invalid
            adminToken = null;
            localStorage.removeItem('adminToken');
            return false;
        }
    } catch (err) {
        console.error('Session verification error:', err);
        return false;
    }
}

// Admin login form
document.getElementById('adminLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('adminUsername').value;
    const password = document.getElementById('adminPassword').value;
    const errorDiv = document.getElementById('loginError');
    
    try {
        const response = await fetch(`${API_URL}/admin/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            // Store token
            adminToken = data.token;
            localStorage.setItem('adminToken', adminToken);
            
            // Hide modal
            hideAdminLoginModal();
            
            // Show admin view
            viewContainers.forEach(v => v.classList.remove('active'));
            document.getElementById('adminView').classList.add('active');
            
            // Update nav
            navLinks.forEach(l => l.classList.remove('active'));
            document.querySelector('[data-view="admin"]').classList.add('active');
            
            // Close sidebar
            sidebar.classList.remove('open');
            document.body.classList.remove('sidebar-open');
            
            // Load admin data
            loadAdminData();
        } else {
            errorDiv.textContent = data.error || 'Invalid credentials';
            errorDiv.className = 'result-box error';
            errorDiv.style.display = 'block';
        }
    } catch (err) {
        errorDiv.textContent = 'Login failed: ' + err.message;
        errorDiv.className = 'result-box error';
        errorDiv.style.display = 'block';
    }
});

// Close login modal buttons
document.getElementById('closeAdminLogin').addEventListener('click', hideAdminLoginModal);
document.getElementById('cancelAdminLogin').addEventListener('click', hideAdminLoginModal);

// Close modal on outside click
window.addEventListener('click', (e) => {
    const modal = document.getElementById('adminLoginModal');
    if (e.target === modal) {
        hideAdminLoginModal();
    }
});

// ===== ADMIN FUNCTIONALITY =====
async function loadAdminData() {
    try {
        const stats = await fetchAPI('/admin/stats');
        
        const statsHtml = `
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-top: 15px;">
                <div style="background: #e3f2fd; padding: 15px; border-radius: 8px;">
                    <h4 style="margin-bottom: 5px;">Total Users</h4>
                    <p style="font-size: 32px; font-weight: bold; color: #1976d2;">${stats.users}</p>
                </div>
                <div style="background: #f3e5f5; padding: 15px; border-radius: 8px;">
                    <h4 style="margin-bottom: 5px;">Total Items</h4>
                    <p style="font-size: 32px; font-weight: bold; color: #7b1fa2;">${stats.items}</p>
                </div>
                <div style="background: #e8f5e9; padding: 15px; border-radius: 8px;">
                    <h4 style="margin-bottom: 5px;">Available</h4>
                    <p style="font-size: 32px; font-weight: bold; color: #388e3c;">${stats.items_available}</p>
                </div>
                <div style="background: #ffebee; padding: 15px; border-radius: 8px;">
                    <h4 style="margin-bottom: 5px;">Checked Out</h4>
                    <p style="font-size: 32px; font-weight: bold; color: #d32f2f;">${stats.items_out}</p>
                </div>
                <div style="background: #fff3e0; padding: 15px; border-radius: 8px;">
                    <h4 style="margin-bottom: 5px;">Maintenance</h4>
                    <p style="font-size: 32px; font-weight: bold; color: #f57c00;">${stats.items_maintenance}</p>
                </div>
                <div style="background: #fce4ec; padding: 15px; border-radius: 8px;">
                    <h4 style="margin-bottom: 5px;">Transactions</h4>
                    <p style="font-size: 32px; font-weight: bold; color: #c2185b;">${stats.transactions}</p>
                </div>
            </div>
        `;
        
        document.getElementById('dbStats').innerHTML = statsHtml;
    } catch (err) {
        document.getElementById('dbStats').innerHTML = `<p style="color: red;">Error loading stats: ${err.message}</p>`;
    }
}

// Initialize admin collection browser
const loadCollectionBtn = document.getElementById('loadCollectionBtn');
if (loadCollectionBtn) {
    loadCollectionBtn.addEventListener('click', async () => {
        const collection = document.getElementById('collectionSelect').value;
        const container = document.getElementById('collectionData');
        
        container.innerHTML = '<p>Loading...</p>';
        
        try {
            const data = await fetchAPI(`/admin/collections/${collection}`);
            
            if (data.length === 0) {
                container.innerHTML = '<p>No documents found</p>';
                return;
            }
            
            container.innerHTML = `
                <div style="background: #f5f5f5; padding: 15px; border-radius: 8px; max-height: 500px; overflow-y: auto;">
                    <pre style="margin: 0; font-size: 12px; white-space: pre-wrap;">${JSON.stringify(data, null, 2)}</pre>
                </div>
            `;
        } catch (err) {
            container.innerHTML = `<p style="color: red;">Error: ${err.message}</p>`;
        }
    });
}
