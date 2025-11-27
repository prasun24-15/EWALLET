const Customer = require('../models/customer');
const Card = require('../models/card');
const Transaction = require('../models/transaction');
const { InvokeCustomError } = require('../errors/InvokeCustomError');
const { default: axios } = require('axios');
const moment = require('moment');

SECRET_KEY = process.env.RECAPTCHA_SECRET_KEY

exports.addCustomer = async (req, res, next) => {
    try {
        const customer = await Customer.findByCredentials(req.body.email)
        if (customer) throw new InvokeCustomError('MongoError')
        const newCustomer = new Customer(req.body)

        await newCustomer.save()
        res.status(201).send()
    } catch (err) {
        next(err)
    }
}

exports.getCustomer = async (req, res, next) => {
    try {
        const customer = await Customer.findByCredentials(req.body.email, req.body.password)
        if (!customer) throw new InvokeCustomError('AccountNotFoundError');
        const token = await customer.generateAuthToken();
        res.send({ customer, token })
    } catch (err) {
        next(err)
    }
}

exports.getProfile = async (req, res, next) => {
    try {
        const customer = await Customer.findById(req.customer._id).populate('card');
        if (!customer) throw new InvokeCustomError('AccountNotFoundError');
        
        res.send({
            id: customer._id,
            first_name: customer.first_name,
            last_name: customer.last_name,
            email: customer.email,
            balance: customer.card?.amount || 0,
            created_at: moment(customer.createdAt).format('MMM DD YYYY')
        });
    } catch (err) {
        next(err)
    }
}

exports.getBalance = async (req, res, next) => {
    try {
        const customer = await Customer.findById(req.customer._id).populate('card');
        if (!customer) throw new InvokeCustomError('AccountNotFoundError');
        
        res.send({
            balance: customer.card?.amount || 0,
            currency: 'INR'
        });
    } catch (err) {
        next(err)
    }
}

exports.getDashboardStats = async (req, res, next) => {
    try {
        const customer = req.customer;
        
        // Get all transactions for the customer
        const debitTransactions = await Transaction.find({'_id': { $in: customer.transactions}});
        const creditTransactions = await Transaction.find({'destination': { $in: customer._id }});
        
        // Calculate statistics
        const totalSent = debitTransactions.reduce((sum, t) => sum + t.amount, 0);
        const totalReceived = creditTransactions.reduce((sum, t) => sum + t.amount, 0);
        const totalTransactions = debitTransactions.length + creditTransactions.length;
        
        // Get current balance
        const customerWithCard = await Customer.findById(customer._id).populate('card');
        const currentBalance = customerWithCard.card?.amount || 0;
        
        // Get recent activity (last 7 days)
        const sevenDaysAgo = moment().subtract(7, 'days').toDate();
        const recentDebit = debitTransactions.filter(t => t.createdAt >= sevenDaysAgo);
        const recentCredit = creditTransactions.filter(t => t.createdAt >= sevenDaysAgo);
        const recentActivity = recentDebit.length + recentCredit.length;
        
        res.send({
            current_balance: currentBalance,
            total_sent: totalSent,
            total_received: totalReceived,
            total_transactions: totalTransactions,
            recent_activity: recentActivity,
            currency: 'INR'
        });
    } catch (err) {
        next(err)
    }
}

exports.searchUsers = async (req, res, next) => {
    try {
        const keyword = req.query.keyword;
        const currentUserEmail = req.customer.email;
        
        if (!keyword || keyword.length < 2) {
            return res.status(200).send({ users: [] });
        }
        
        // Search for users by email (excluding current user)
        const users = await Customer.find({
            email: { $regex: keyword, $options: 'i' },
            email: { $ne: currentUserEmail }
        })
        .select('first_name last_name email')
        .limit(10);
        
        const userList = users.map(user => ({
            id: user._id,
            name: `${user.first_name} ${user.last_name}`,
            email: user.email
        }));
        
        res.status(200).send({ users: userList });
    } catch (err) {
        next(err)
    }
}

exports.recharge = async (req, res, next) => {
    try {
        const amount = Number(req.body.amount);
        const customer = req.customer; // Already fetched by auth middleware
        
        if (!amount || amount <= 0 || isNaN(amount)) {
            throw new InvokeCustomError('PayloadValidationError', 'Amount must be greater than 0');
        }
        
        if (amount > 100000) {
            throw new InvokeCustomError('PayloadValidationError', 'Maximum recharge amount is ₹100,000');
        }
        
        // Ensure customer has a card
        if (!customer.card) {
            throw new InvokeCustomError('AccountNotFoundError', 'Card not found for this account. Please contact support.');
        }
        
        const card = await Card.findById(customer.card);
        if (!card) {
            throw new InvokeCustomError('AccountNotFoundError', 'Card not found for this account');
        }
        
        const Transaction = require('../models/transaction');
        const newUid = require('../utils/uuidGenerator');
        const client = require('../db/mongoose');
        
        // Create a transaction record for the recharge
        const transaction = new Transaction({
            _id: newUid('txn'),
            amount: amount,
            description: req.body.description || 'Wallet Recharge',
            source: customer._id, // Self-recharge
            destination: customer._id, // Self-recharge
            status: 'captured'
        });
        
        const session = await client.startSession();
        try {
            session.startTransaction();
            
            // Add money to wallet
            card.amount += amount;
            await card.save({ session });
            
            // Save transaction
            await transaction.save({ session });
            
            // Add transaction to customer's transaction list
            if (!customer.transactions) {
                customer.transactions = [];
            }
            customer.transactions.push(transaction._id);
            await customer.save({ session });
            
            await session.commitTransaction();
            
            // Reload card to get updated balance (card was already updated in transaction)
            const updatedCard = await Card.findById(customer.card);
            
            res.status(200).send({
                message: `Wallet recharged successfully with ₹${amount}`,
                amount: amount,
                new_balance: updatedCard.amount,
                transaction_id: transaction._id
            });
        } catch (err) {
            await session.abortTransaction();
            console.error('Recharge transaction error:', err);
            throw err;
        } finally {
            session.endSession();
        }
    } catch (err) {
        console.error('Recharge error:', err);
        next(err);
    }
}

exports.post_logout = async (req, res, next) => {
    try {
        req.user.tokens = req.user.tokens.filter((token) => {
            return token.token !== req.token
        })
        await req.user.save()
        res.send()
    } catch (err) {
       next(err)
    }
}
