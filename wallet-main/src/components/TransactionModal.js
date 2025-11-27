import React from 'react';
import { X, CheckCircle, Send, CreditCard } from 'lucide-react';

const TransactionModal = ({ isOpen, onClose, transaction }) => {
  if (!isOpen || !transaction) return null;

  const { type, amount, recipient, description, new_balance, transaction_id } = transaction;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-scale-in">
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
              type === 'transfer' ? 'bg-blue-100' : 'bg-green-100'
            }`}>
              {type === 'transfer' ? (
                <Send className="h-6 w-6 text-blue-600" />
              ) : (
                <CreditCard className="h-6 w-6 text-green-600" />
              )}
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">
                {type === 'transfer' ? 'Money Sent!' : 'Recharge Successful!'}
              </h3>
              <p className="text-sm text-gray-500">Transaction completed</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div className="bg-gray-50 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-gray-600">Amount</span>
              <span className="text-2xl font-bold text-gray-900">₹{amount.toFixed(2)}</span>
            </div>
            
            {type === 'transfer' && recipient && (
              <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                <span className="text-gray-600">To</span>
                <span className="font-medium text-gray-900">{recipient}</span>
              </div>
            )}
            
            {description && (
              <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                <span className="text-gray-600">Description</span>
                <span className="font-medium text-gray-900">{description}</span>
              </div>
            )}
            
            {transaction_id && (
              <div className="flex items-center justify-between pt-2 border-t border-gray-200">
                <span className="text-gray-600">Transaction ID</span>
                <span className="font-mono text-xs text-gray-500">{transaction_id}</span>
              </div>
            )}
          </div>

          {new_balance !== undefined && (
            <div className="bg-blue-50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <span className="text-blue-600 font-medium">New Balance</span>
                <span className="text-2xl font-bold text-blue-600">₹{new_balance.toFixed(2)}</span>
              </div>
            </div>
          )}

          <div className="flex items-center space-x-2 text-green-600 pt-2">
            <CheckCircle className="h-5 w-5" />
            <span className="text-sm font-medium">Transaction verified and completed</span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="mt-6 w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 transition-colors"
        >
          Done
        </button>
      </div>
    </div>
  );
};

export default TransactionModal;

