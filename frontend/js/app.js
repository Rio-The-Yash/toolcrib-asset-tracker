const API_URL = 'http://localhost:5000/api';

// Tab switching
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tabName = btn.dataset.tab;
        
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        
        btn.classList.add('active');
        document.getElementById(tabName).classList.add('active');
        
        if (tabName === 'scan') {
            startCamera();
        } else if (tabName === 'items') {
            loadItems();
        } else if (tabName === 'users') {
            loadUsers();
        } else if (tabName === 'checkout') {
            loadUsersForCheckout();
        }
    });
});

// Camera handling
let stream = null;

async function startCamera() {
    try {
        stream = await navigator.mediaDevices.getUserMedia({ 
            video: { facingMode: 'environment', width: 640, height: 480 } 
        });
        document.getElementById('video').srcObject = stream;
    } catch (err) {
        showResult('scanResult', 'Camera access denied or not available', false);
    }
}

document.getElementById('scanBtn').addEventListener('click', async () => {
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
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
                showResult('scanResult', `Scanned: ${barcode}`, true);
                
                // Auto-fill checkout field if on checkout tab
                document.getElementById('checkoutBarcode').value = barcode;
            } else {
                showResult('scanResult', 'No barcode detected. Try again.', false);
            }
        } catch (err) {
            showResult('scanResult', 'Scan failed: ' + err.message, false);
        }
    }, 'image/jpeg');
});

// Checkout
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
    const dueDays = parseInt(document.getElementById('dueDays').value);
    const notes = document.getElementById('checkoutNotes').value;
    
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
    } catch (err) {
        showResult('checkoutResult', err.message, false);
    }
});

// Checkin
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
    } catch (err) {
        showResult('checkinResult', err.message, false);
    }
});

// Items
async function loadItems() {
    const items = await fetchAPI('/items');
    const container = document.getElementById('itemsList');
    
    container.innerHTML = items.map(item => `
        <div class="item-card ${item.status}">
            <h3>${item.name}</h3>
            <p><strong>Barcode:</strong> ${item.barcode}</p>
            <p><strong>Category:</strong> ${item.category}</p>
            <p><strong>Status:</strong> ${item.status}</p>
            <p><strong>Location:</strong> ${item.location}</p>
        </div>
    `).join('');
}

// Users
async function loadUsers() {
    const users = await fetchAPI('/users');
    const container = document.getElementById('usersList');
    
    container.innerHTML = users.map(user => `
        <div class="user-card">
            <h3>${user.name}</h3>
            <p><strong>ID:</strong> ${user.employeeId}</p>
            <p><strong>Role:</strong> ${user.role}</p>
            <p><strong>Quota:</strong> ${user.quota}</p>
        </div>
    `).join('');
}

// Helpers
async function fetchAPI(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: { 'Content-Type': 'application/json' }
    };
    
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
}

// Initialize
startCamera();
