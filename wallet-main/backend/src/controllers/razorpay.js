const { v4: uuidv4 } = require('uuid')
const Razorpay = require('razorpay')
const RazorpayPayment = require('../models/razorpayPayment')
const moment = require('moment')
const RazorpayOrder = require('../models/razorpayOrder')
const Card = require('../models/card')
const { InvokeCustomError } = require('../errors/InvokeCustomError')

// Lazy initialization of Razorpay - only when credentials are available
let razorpay = null;

const getRazorpayInstance = () => {
    if (!razorpay) {
        const keyId = process.env.RAZORPAY_KEY_ID;
        const keySecret = process.env.RAZORPAY_KEY_SECRET;
        
        if (!keyId || !keySecret || keyId === 'your_razorpay_key_id' || keySecret === 'your_razorpay_key_secret') {
            throw new InvokeCustomError('RazorpayConfigError', 'Razorpay credentials are not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your .env file.');
        }
        
        razorpay = new Razorpay({
            key_id: keyId,
            key_secret: keySecret
        });
    }
    return razorpay;
}

exports.order = async (req, res, next) => {
    try {
        const razorpayInstance = getRazorpayInstance();
        const amount = req.body.amount*100
        const options = {
            amount: amount,
            currency: 'INR',
            receipt: uuidv4(),
            payment_capture: 1
        }

        const raz_order = await razorpayInstance.orders.create(options)
        const order = new RazorpayOrder({
            _id: raz_order.id,
            amount: req.body.amount,
            status: raz_order.status,
            customer: req.customer._id,
            createdAt: raz_order.created_at
        })
        await order.save();
        res.status(201).send({
            order_id: raz_order.id,
            amount: raz_order.amount
        })
    } catch(err) {
        // Razorpay only throws error named 'Error', so manually changing properties to pass to error handler middleware
        err.name = 'RazorpayCreateOrderError'
        err.httpStatus = 424
        err.message = 'Razorpay cannot process your request right now! Please try again later'
        next(err)
    }
}

exports.payment = async (req, res, next) => {
    const customer = req.customer;
    try {
        const razorpayInstance = getRazorpayInstance();
        // Handle both possible request body structures
        const paymentId = req.body.razorpayPaymentId || req.body.payment_id;
        
        if (!paymentId) {
            throw new InvokeCustomError('PayloadValidationError', 'Payment ID is required');
        }

        const raz_payment = await razorpayInstance.payments.fetch(paymentId)
    
        const payment = new RazorpayPayment({
            _id: raz_payment.id,
            razorpay_order: raz_payment.order_id,
            description: raz_payment.description,
            amount: raz_payment.amount/100, // api returning amount in paise
            status: raz_payment.status,
            method: raz_payment.method,
            customer: customer._id,
            error_description: raz_payment.error_description,
            error_code: raz_payment.error_code
        })
        await payment.save()
    
        // Update wallet balance only if payment is successful
        if (raz_payment.status === 'captured') {
            await Card.findByIdAndUpdate(customer.card, { 
                $inc: { amount: raz_payment.amount/100 } 
            });
        }
        
        res.status(201).send({ 
            message: `Your e-Wallet is recharged with amount ${raz_payment.amount/100} via Razorpay!`,
            status: raz_payment.status,
            amount: raz_payment.amount/100
        })
    } catch (err) {
        next(err)
    }
}

exports.getRechargeHistory = async (req, res, next) => {
    let payload = []
    try {
        const customer = req.customer;
        const page = parseInt(req.query.page) || 1;
        const pageSize = 10;
        const skip = (page - 1) * pageSize;
        
        const razorData = await RazorpayPayment.find({'customer': customer._id})
            .sort({createdAt: -1})
            .skip(skip)
            .limit(pageSize);
        
        const total = await RazorpayPayment.countDocuments({'customer': customer._id});
        
        for (let data of razorData) {
            payload.push({
                'payment_id': data._id,
                'order_id': data.razorpay_order,
                'amount': Number(data.amount),
                'status': data.status,
                'method': data.method,
                'error_description': data.error_description,
                'date': moment(data.createdAt).format('MMM DD YYYY, h:mm a')
            })
        }
        
        return res.status(200).send({
            data: payload,
            total: total,
            page: page,
            pageSize: pageSize,
            totalPages: Math.ceil(total / pageSize)
        });
    } catch (err) {
        next(err)
    }  
}

exports.get_recharge_history = async (req, res, next) => {
    let payload = []
    try{
        const customer = req.customer
        const razorData = await RazorpayPayment.find({'customer': customer._id}).sort({createdAt: -1})
        
        for (let data of razorData) {
            payload.push({
                'payment_id': data._id,
                'order_id': data.razorpay_order,
                'amount': Number(data.amount),
                'status': data.status,
                'method': data.method,
                'error_description': data.error_description,
                'date': moment(data.createdAt).format('MMM DD YYYY, h:mm a')
            })
        }
        return res.status(200).send(payload)
    } catch (err) {
        next(err)
    }  
}
