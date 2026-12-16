import dotenv from 'dotenv'
dotenv.config()

import mongoose from 'mongoose'

async function connectDB(){
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI)
        console.log('mongo db connected')
    } catch (error) {
        console.error(`DB Connection Error: ${error.message}`)
        process.exit(1)
    }
}

export default connectDB;
