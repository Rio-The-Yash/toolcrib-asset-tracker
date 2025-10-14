from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from pymongo import MongoClient
from bson import ObjectId
import cv2
import numpy as np
from pyzbar.pyzbar import decode
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
import io
from functools import wraps
import secrets

load_dotenv()

app = Flask(__name__)
CORS(app)

# MongoDB connection
client = MongoClient(os.getenv('MONGO_URI'))
db = client.toolcrib

# Helper: Convert ObjectId to string
def serialize_doc(doc):
    if doc and '_id' in doc:
        doc['_id'] = str(doc['_id'])
    return doc

# Simple session storage (in production, use Redis or proper session management)
admin_sessions = {}

# Admin credentials (in production, use environment variables and hashed passwords)
ADMIN_USERNAME = os.getenv('ADMIN_USERNAME', 'admin')
ADMIN_PASSWORD = os.getenv('ADMIN_PASSWORD', 'admin123')

def require_admin(f):
    @wraps(f)
    def decorated_function(*args, **kwargs):
        token = request.headers.get('Authorization')
        
        if not token or token not in admin_sessions:
            return jsonify({'error': 'Unauthorized'}), 401
        
        return f(*args, **kwargs)
    return decorated_function

# Admin login endpoint
@app.route('/api/admin/login', methods=['POST'])
def admin_login():
    """Admin login"""
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
        # Generate session token
        token = secrets.token_hex(32)
        admin_sessions[token] = {'username': username, 'login_time': datetime.utcnow()}
        
        return jsonify({
            'success': True,
            'token': token,
            'message': 'Login successful'
        })
    else:
        return jsonify({'error': 'Invalid credentials'}), 401

@app.route('/api/admin/logout', methods=['POST'])
def admin_logout():
    """Admin logout"""
    token = request.headers.get('Authorization')
    
    if token in admin_sessions:
        del admin_sessions[token]
    
    return jsonify({'success': True, 'message': 'Logged out successfully'})

@app.route('/api/admin/verify', methods=['GET'])
def verify_admin():
    """Verify admin session"""
    token = request.headers.get('Authorization')
    
    if token and token in admin_sessions:
        return jsonify({'authenticated': True})
    else:
        return jsonify({'authenticated': False}), 401

# ===== BARCODE DECODING =====
@app.route('/api/decode', methods=['POST'])
def decode_barcode():
    """Decode barcode/QR from uploaded image"""
    try:
        if 'image' not in request.files:
            return jsonify({'error': 'No image uploaded'}), 400
        
        file = request.files['image']
        
        # Convert to OpenCV format
        in_memory_file = io.BytesIO()
        file.save(in_memory_file)
        data = np.frombuffer(in_memory_file.getvalue(), dtype=np.uint8)
        img = cv2.imdecode(data, cv2.IMREAD_COLOR)
        
        # Decode barcodes
        barcodes = decode(img)
        
        results = []
        for barcode in barcodes:
            results.append({
                'type': barcode.type,
                'data': barcode.data.decode('utf-8'),
                'quality': barcode.quality
            })
        
        return jsonify({'success': True, 'barcodes': results})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ===== ITEMS CRUD =====
@app.route('/api/items', methods=['GET'])
def get_items():
    """Get all items with optional search"""
    query = request.args.get('q', '')
    
    if query:
        items = list(db.items.find({
            '$or': [
                {'name': {'$regex': query, '$options': 'i'}},
                {'barcode': {'$regex': query, '$options': 'i'}},
                {'category': {'$regex': query, '$options': 'i'}}
            ]
        }))
    else:
        items = list(db.items.find())
    
    return jsonify([serialize_doc(item) for item in items])

@app.route('/api/items/<barcode>', methods=['GET'])
def get_item(barcode):
    """Get item by barcode"""
    item = db.items.find_one({'barcode': barcode})
    if item:
        return jsonify(serialize_doc(item))
    return jsonify({'error': 'Item not found'}), 404

@app.route('/api/items', methods=['POST'])
def create_item():
    """Create new item"""
    data = request.json
    
    # Check if barcode already exists
    if db.items.find_one({'barcode': data['barcode']}):
        return jsonify({'error': 'Barcode already exists'}), 400
    
    item = {
        'barcode': data['barcode'],
        'name': data['name'],
        'category': data.get('category', ''),
        'serial': data.get('serial', ''),
        'status': data.get('status', 'available'),
        'location': data.get('location', ''),
        'createdAt': datetime.utcnow()
    }
    
    result = db.items.insert_one(item)
    item['_id'] = str(result.inserted_id)
    
    return jsonify(item), 201

@app.route('/api/items/<item_id>', methods=['PUT'])
def update_item(item_id):
    """Update existing item"""
    try:
        data = request.json
        
        update_data = {
            'name': data['name'],
            'category': data.get('category', ''),
            'serial': data.get('serial', ''),
            'status': data.get('status', 'available'),
            'location': data.get('location', ''),
            'updatedAt': datetime.utcnow()
        }
        
        # Only update barcode if it's different and doesn't conflict
        if 'barcode' in data:
            existing = db.items.find_one({'barcode': data['barcode'], '_id': {'$ne': ObjectId(item_id)}})
            if existing:
                return jsonify({'error': 'Barcode already exists'}), 400
            update_data['barcode'] = data['barcode']
        
        result = db.items.update_one(
            {'_id': ObjectId(item_id)},
            {'$set': update_data}
        )
        
        if result.matched_count == 0:
            return jsonify({'error': 'Item not found'}), 404
        
        return jsonify({'success': True, 'message': 'Item updated successfully'})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/items/<item_id>', methods=['DELETE'])
def delete_item(item_id):
    """Delete item"""
    try:
        result = db.items.delete_one({'_id': ObjectId(item_id)})
        
        if result.deleted_count == 0:
            return jsonify({'error': 'Item not found'}), 404
        
        return jsonify({'success': True, 'message': 'Item deleted successfully'})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ===== USERS CRUD =====
@app.route('/api/users', methods=['GET'])
def get_users():
    """Get all users"""
    users = list(db.users.find())
    return jsonify([serialize_doc(user) for user in users])

@app.route('/api/users', methods=['POST'])
def create_user():
    """Create new user"""
    data = request.json
    
    if db.users.find_one({'employeeId': data['employeeId']}):
        return jsonify({'error': 'Employee ID already exists'}), 400
    
    user = {
        'employeeId': data['employeeId'],
        'name': data['name'],
        'role': data.get('role', 'technician'),
        'active': data.get('active', True),
        'quota': data.get('quota', 5),
        'createdAt': datetime.utcnow()
    }
    
    result = db.users.insert_one(user)
    user['_id'] = str(result.inserted_id)
    
    return jsonify(user), 201

@app.route('/api/users/<user_id>', methods=['PUT'])
def update_user(user_id):
    """Update existing user"""
    try:
        data = request.json
        
        update_data = {
            'name': data['name'],
            'role': data.get('role', 'technician'),
            'active': data.get('active', True),
            'quota': data.get('quota', 5),
            'updatedAt': datetime.utcnow()
        }
        
        # Only update employeeId if different and doesn't conflict
        if 'employeeId' in data:
            existing = db.users.find_one({'employeeId': data['employeeId'], '_id': {'$ne': ObjectId(user_id)}})
            if existing:
                return jsonify({'error': 'Employee ID already exists'}), 400
            update_data['employeeId'] = data['employeeId']
        
        result = db.users.update_one(
            {'_id': ObjectId(user_id)},
            {'$set': update_data}
        )
        
        if result.matched_count == 0:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({'success': True, 'message': 'User updated successfully'})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/users/<user_id>', methods=['DELETE'])
def delete_user(user_id):
    """Delete user"""
    try:
        result = db.users.delete_one({'_id': ObjectId(user_id)})
        
        if result.deleted_count == 0:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({'success': True, 'message': 'User deleted successfully'})
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ===== TRANSACTIONS =====
@app.route('/api/transactions/checkout', methods=['POST'])
def checkout_item():
    """Check out an item"""
    data = request.json
    barcode = data.get('barcode')
    employee_id = data.get('employeeId')
    due_days = data.get('dueDays', 7)
    
    # Validate item
    item = db.items.find_one({'barcode': barcode})
    if not item:
        return jsonify({'error': 'Item not found'}), 404
    
    if item['status'] not in ['available']:
        return jsonify({'error': f'Item is currently {item["status"]}'}), 400
    
    # Validate user
    user = db.users.find_one({'employeeId': employee_id})
    if not user:
        return jsonify({'error': 'User not found'}), 404
    
    if not user.get('active', True):
        return jsonify({'error': 'User account is inactive'}), 400
    
    # Check quota
    active_checkouts = db.transactions.count_documents({
        'userId': employee_id,
        'type': 'checkout',
        'returnedAt': {'$exists': False}
    })
    
    if active_checkouts >= user['quota']:
        return jsonify({'error': f'User has reached checkout limit ({user["quota"]})'}), 400
    
    # Create transaction
    transaction = {
        'itemId': barcode,
        'userId': employee_id,
        'type': 'checkout',
        'ts': datetime.utcnow(),
        'dueDate': datetime.utcnow() + timedelta(days=due_days),
        'notes': data.get('notes', '')
    }
    
    db.transactions.insert_one(transaction)
    
    # Update item status
    db.items.update_one(
        {'barcode': barcode},
        {'$set': {'status': 'out'}}
    )
    
    # Log audit
    db.audits.insert_one({
        'actorId': employee_id,
        'action': 'checkout',
        'target': barcode,
        'ts': datetime.utcnow(),
        'details': f'Checked out {item["name"]}'
    })
    
    return jsonify({
        'success': True,
        'message': f'{item["name"]} checked out to {user["name"]}'
    })

@app.route('/api/transactions/checkin', methods=['POST'])
def checkin_item():
    """Check in an item"""
    data = request.json
    barcode = data.get('barcode')
    
    # Validate item
    item = db.items.find_one({'barcode': barcode})
    if not item:
        return jsonify({'error': 'Item not found'}), 404
    
    if item['status'] != 'out':
        return jsonify({'error': 'Item is not checked out'}), 400
    
    # Create transaction
    transaction = {
        'itemId': barcode,
        'type': 'checkin',
        'ts': datetime.utcnow(),
        'notes': data.get('notes', '')
    }
    
    db.transactions.insert_one(transaction)
    
    # Update item status to available
    db.items.update_one(
        {'barcode': barcode},
        {'$set': {'status': 'available'}}
    )
    
    # Log audit
    db.audits.insert_one({
        'actorId': 'system',
        'action': 'checkin',
        'target': barcode,
        'ts': datetime.utcnow(),
        'details': f'Checked in {item["name"]}'
    })
    
    return jsonify({
        'success': True,
        'message': f'{item["name"]} checked in successfully'
    })

@app.route('/api/transactions', methods=['GET'])
def get_transactions():
    """Get transaction history"""
    limit = int(request.args.get('limit', 100))
    transactions = list(db.transactions.find().sort('ts', -1).limit(limit))
    return jsonify([serialize_doc(t) for t in transactions])

# ===== REPORTS =====
@app.route('/api/reports/overdue', methods=['GET'])
def get_overdue():
    """Get overdue items"""
    overdue = list(db.transactions.find({
        'type': 'checkout',
        'dueDate': {'$lt': datetime.utcnow()},
        'returnedAt': {'$exists': False}
    }))
    
    return jsonify([serialize_doc(t) for t in overdue])

# ===== ADMIN ENDPOINTS (PROTECTED) =====
@app.route('/api/admin/stats', methods=['GET'])
@require_admin
def get_stats():
    """Get database statistics"""
    stats = {
        'users': db.users.count_documents({}),
        'items': db.items.count_documents({}),
        'transactions': db.transactions.count_documents({}),
        'audits': db.audits.count_documents({}),
        'items_available': db.items.count_documents({'status': 'available'}),
        'items_out': db.items.count_documents({'status': 'out'}),
        'items_maintenance': db.items.count_documents({'status': 'maintenance'}),
    }
    return jsonify(stats)

@app.route('/api/admin/collections/<collection>', methods=['GET'])
@require_admin
def get_collection_data(collection):
    """Get all documents from a collection"""
    allowed_collections = ['users', 'items', 'transactions', 'audits']
    
    if collection not in allowed_collections:
        return jsonify({'error': 'Invalid collection'}), 400
    
    limit = int(request.args.get('limit', 100))
    docs = list(db[collection].find().limit(limit))
    
    return jsonify([serialize_doc(doc) for doc in docs])

@app.route('/api/health', methods=['GET'])
def health():
    """Health check"""
    return jsonify({'status': 'ok', 'db': 'connected', 'timestamp': datetime.utcnow().isoformat()})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
