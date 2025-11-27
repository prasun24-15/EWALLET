import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Wallet, LogOut, User, Sparkles, History, TrendingUp, FileText } from 'lucide-react';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 nav-glass">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-14">
          <Link to="/" className="flex items-center space-x-2 group">
            <div className="relative">
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <Wallet className="h-4 w-4 text-white" />
              </div>
              <div className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full flex items-center justify-center">
                <Sparkles className="h-1.5 w-1.5 text-white" />
              </div>
            </div>
            <div>
              <span className="text-lg font-bold text-gray-900">Wallet</span>
              <p className="text-xs text-gray-500 -mt-0.5">Premium</p>
            </div>
          </Link>

          <div className="flex items-center space-x-4">
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  className="text-gray-600 hover:text-gray-900 transition-all duration-300 font-medium hover-lift text-sm"
                >
                  Dashboard
                </Link>
                <Link
                  to="/transfer"
                  className="text-gray-600 hover:text-gray-900 transition-all duration-300 font-medium hover-lift text-sm"
                >
                  Transfer
                </Link>
                <Link
                  to="/recharge"
                  className="text-gray-600 hover:text-gray-900 transition-all duration-300 font-medium hover-lift text-sm"
                >
                  Recharge
                </Link>
                <Link
                  to="/esign"
                  className="text-gray-600 hover:text-gray-900 transition-all duration-300 font-medium hover-lift text-sm flex items-center space-x-1"
                >
                  <FileText className="h-4 w-4" />
                  <span>eSign</span>
                </Link>
                <Link
                  to="/transaction-history"
                  className="text-gray-600 hover:text-gray-900 transition-all duration-300 font-medium hover-lift text-sm flex items-center space-x-1"
                >
                  <TrendingUp className="h-4 w-4" />
                  <span>Transactions</span>
                </Link>
                <Link
                  to="/recharge-history"
                  className="text-gray-600 hover:text-gray-900 transition-all duration-300 font-medium hover-lift text-sm flex items-center space-x-1"
                >
                  <History className="h-4 w-4" />
                  <span>History</span>
                </Link>
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 bg-gray-100 rounded-lg flex items-center justify-center border border-gray-200">
                    <User className="h-4 w-4 text-gray-600" />
                  </div>
                  <span className="text-gray-900 font-medium text-sm">{user.first_name}</span>
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center space-x-1 text-gray-600 hover:text-red-600 transition-all duration-300 font-medium hover-lift text-sm"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-gray-600 hover:text-gray-900 transition-all duration-300 font-medium hover-lift text-sm"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="btn-primary"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar; 