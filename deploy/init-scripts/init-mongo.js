// Switch to the toolcrib database
db = db.getSiblingDB('toolcrib');

// Create application user with readWrite privileges
db.createUser({
  user: 'assetadmin',
  pwd: 'changeme',
  roles: [
    {
      role: 'readWrite',
      db: 'toolcrib'
    }
  ]
});

print('✅ User assetadmin created for toolcrib database');

// Create collections with indexes
db.createCollection('users');
db.createCollection('items');
db.createCollection('transactions');
db.createCollection('audits');

print('✅ Collections created');

// Create indexes
db.users.createIndex({ employeeId: 1 }, { unique: true });
db.users.createIndex({ name: 1 });

db.items.createIndex({ barcode: 1 }, { unique: true });
db.items.createIndex({ name: 'text', category: 'text' });
db.items.createIndex({ status: 1 });

db.transactions.createIndex({ itemId: 1 });
db.transactions.createIndex({ userId: 1 });
db.transactions.createIndex({ ts: -1 });
db.transactions.createIndex({ dueDate: 1 });

db.audits.createIndex({ ts: -1 });
db.audits.createIndex({ actorId: 1 });

print('✅ Indexes created');

// Seed sample data
db.users.insertMany([
  {
    employeeId: 'EMP001',
    name: 'John Smith',
    role: 'technician',
    active: true,
    quota: 5,
    createdAt: new Date()
  },
  {
    employeeId: 'EMP002',
    name: 'Sarah Johnson',
    role: 'engineer',
    active: true,
    quota: 10,
    createdAt: new Date()
  },
  {
    employeeId: 'EMP003',
    name: 'Mike Davis',
    role: 'supervisor',
    active: true,
    quota: 15,
    createdAt: new Date()
  }
]);

print('✅ Sample users inserted');

db.items.insertMany([
  {
    barcode: '1234567890123',
    name: 'Digital Multimeter',
    category: 'test-equipment',
    serial: 'DMM-001',
    status: 'available',
    location: 'Shelf A-3',
    createdAt: new Date()
  },
  {
    barcode: '2345678901234',
    name: 'Cordless Drill',
    category: 'power-tools',
    serial: 'DRL-002',
    status: 'available',
    location: 'Shelf B-1',
    createdAt: new Date()
  },
  {
    barcode: '3456789012345',
    name: 'Oscilloscope',
    category: 'test-equipment',
    serial: 'OSC-003',
    status: 'available',
    location: 'Cabinet C-2',
    createdAt: new Date()
  },
  {
    barcode: '4567890123456',
    name: 'Soldering Station',
    category: 'tools',
    serial: 'SOL-004',
    status: 'available',
    location: 'Workbench 1',
    createdAt: new Date()
  },
  {
    barcode: '5678901234567',
    name: 'Wire Stripper Set',
    category: 'hand-tools',
    serial: 'WS-005',
    status: 'available',
    location: 'Drawer D-4',
    createdAt: new Date()
  }
]);

print('✅ Sample items inserted');

// Insert a sample transaction
db.transactions.insertOne({
  itemId: '1234567890123',
  userId: 'EMP001',
  type: 'checkout',
  ts: new Date(),
  dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  notes: 'Initial test checkout'
});

print('✅ Sample transaction inserted');

// Create audit log entry
db.audits.insertOne({
  actorId: 'system',
  action: 'database_initialized',
  target: 'toolcrib',
  ts: new Date(),
  details: 'Database initialized with seed data'
});

print('✅ Audit log initialized');

print('\n🎉 MongoDB initialization complete!\n');
print('Database: toolcrib');
print('User: assetadmin');
print('Password: changeme');
print('\nConnection string: mongodb://assetadmin:changeme@localhost:27017/toolcrib?authSource=toolcrib');
