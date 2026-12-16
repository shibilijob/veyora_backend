import dotenv from 'dotenv'
dotenv.config()

import cors from 'cors'
import express from 'express'
import cookieParsor from 'cookie-parser'
import { toNodeHandler } from 'better-auth/node'
import { auth } from './config/auth.js'
import authRoutes from './modules/auth/auth.routes.js'
import categoryRoutes from './modules/category/category.routes.js'
import productRoutes from './modules/product/product.routes.js'
import cartRoutes from './modules/cart/cart.routes.js'
import orderRoutes from './modules/order/order.routes.js'
import wishlistRoutes from './modules/wishlist/wishlist.routes.js'

const app = express()

// Trust Render's reverse proxy for HTTPS protocol & secure cookies
app.set('trust proxy', 1)

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)

// middlewares
app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) return callback(null, true)
            const normalized = origin.replace(/\/+$/, '')
            if (allowedOrigins.includes(normalized)) {
                return callback(null, true)
            }
            return callback(new Error('Not allowed by CORS'))
        },
        credentials: true,
    })
)

const betterAuthHandler = toNodeHandler(auth)
const customAuthPaths = new Set([
    '/api/auth/register',
    '/api/auth/login',
    '/api/auth/logout',
    '/api/auth/me',
])

app.all('/api/auth/*splat', (req, res, next) => {
    if (customAuthPaths.has(req.path) || req.path.startsWith('/api/auth/users')) {
        return next()
    }
    return betterAuthHandler(req, res)
})

app.use(express.json())
app.use(cookieParsor())
app.use(express.urlencoded({extended: true}))

// Test route
app.get('/api/health',(req,res)=>{
    res.json({ status: "OK", message: "Server is healthy" });
})

// Routes
app.use('/api/auth',authRoutes)
app.use('/api/category', categoryRoutes)
app.use('/api/product',productRoutes)
app.use('/api/cart',cartRoutes)
app.use('/api/order',orderRoutes)
app.use('/api/wishlist',wishlistRoutes)

app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500
    res.status(statusCode).json({
        success: false,
        message: err.message || 'Internal server error',
    })
})

export default app;