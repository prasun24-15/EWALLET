const path = require('path')
require('dotenv').config({ path: path.join(__dirname, '.env') })
const mongoose = require('mongoose')

console.log('Testing MongoDB connection...')
console.log('MONGODB_URI:', process.env.MONGODB_URI ? 'Set ✓' : 'NOT SET ✗')

if (!process.env.MONGODB_URI) {
  console.error('❌ MONGODB_URI is not set in environment variables')
  process.exit(1)
}

mongoose.connect(process.env.MONGODB_URI)
.then(async () => {
  console.log('✅ MongoDB connected successfully!')
  console.log('Database name:', mongoose.connection.db.databaseName)
  
  try {
    const result = await mongoose.connection.db.admin().ping()
    console.log('✅ Ping test successful - Database is responsive')
  } catch (err) {
    console.log('⚠️  Ping test failed:', err.message)
  }
  
  await mongoose.connection.close()
  console.log('✅ Connection closed successfully.')
  process.exit(0)
})
.catch(err => {
  console.error('❌ MongoDB connection failed!')
  console.error('Error:', err.message)
  process.exit(1)
})

setTimeout(() => {
  console.log('❌ Connection timeout')
  process.exit(1)
}, 10000)

