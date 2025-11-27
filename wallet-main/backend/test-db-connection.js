require('dotenv').config()
const mongoose = require('mongoose')

console.log('Testing MongoDB connection...')
console.log('MongoDB URI:', process.env.MONGODB_URI ? process.env.MONGODB_URI.replace(/:[^:@]+@/, ':****@') : 'NOT SET')

mongoose.connect(process.env.MONGODB_URI)
.then(async () => {
  console.log('✅ MongoDB connected successfully!')
  console.log('Database name:', mongoose.connection.db.databaseName)
  console.log('Connection state:', mongoose.connection.readyState === 1 ? 'Connected' : 'Not connected')
  
  try {
    // Test a simple operation
    const result = await mongoose.connection.db.admin().ping()
    console.log('✅ Ping test successful - Database is responsive')
    console.log('Ping result:', result)
  } catch (err) {
    console.log('⚠️  Ping test failed:', err.message)
  }
  
  // Close connection
  await mongoose.connection.close()
  console.log('✅ Connection closed successfully.')
  process.exit(0)
})
.catch(err => {
  console.error('❌ MongoDB connection failed!')
  console.error('Error:', err.message)
  process.exit(1)
})

// Set timeout to prevent hanging
setTimeout(() => {
  console.log('❌ Connection timeout - MongoDB server may not be reachable')
  process.exit(1)
}, 10000)

