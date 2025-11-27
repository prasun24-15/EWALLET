const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  filePath: {
    type: String,
    required: true
  },
  fileName: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  senderId: {
    type: String,
    ref: 'Customer',
    required: true
  },
  senderName: {
    type: String,
    required: true
  },
  senderEmail: {
    type: String,
    required: true
  },
  recipientEmail: {
    type: String,
    required: false
  },
  message: {
    type: String,
    trim: true
  },
  status: {
    type: String,
    enum: ['pending', 'sent', 'signed', 'expired', 'cancelled'],
    default: 'pending'
  },
  signature: {
    type: String, // Base64 encoded signature image
    required: false
  },
  signatureData: {
    type: mongoose.Schema.Types.Mixed, // Additional signature metadata
    required: false
  },
  signedBy: {
    type: String,
    ref: 'Customer',
    required: false
  },
  signerName: {
    type: String,
    required: false
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  sentAt: {
    type: Date,
    required: false
  },
  signedAt: {
    type: Date,
    required: false
  },
  expiresAt: {
    type: Date,
    required: false
  },
  signedPdfPath: {
    type: String,
    required: false
  },
  signaturePosition: {
    type: String,
    enum: ['bottomRight', 'bottomLeft', 'center', 'custom'],
    default: 'bottomRight'
  },
  signatureCoordinates: {
    x: { type: Number, default: 0 },
    y: { type: Number, default: 0 },
    width: { type: Number, default: 200 },
    height: { type: Number, default: 100 }
  },
  isDeleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for better query performance
documentSchema.index({ senderId: 1, status: 1 });
documentSchema.index({ recipientEmail: 1, status: 1 });
documentSchema.index({ status: 1, expiresAt: 1 });

// Virtual for formatted file size
documentSchema.virtual('formattedFileSize').get(function() {
  const bytes = this.fileSize;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  if (bytes === 0) return '0 Bytes';
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return Math.round(bytes / Math.pow(1024, i) * 100) / 100 + ' ' + sizes[i];
});

// Virtual for document age
documentSchema.virtual('age').get(function() {
  return Math.floor((Date.now() - this.uploadedAt.getTime()) / (1000 * 60 * 60 * 24));
});

// Virtual for days until expiration
documentSchema.virtual('daysUntilExpiration').get(function() {
  if (!this.expiresAt) return null;
  return Math.ceil((this.expiresAt.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
});

// Method to check if document is expired
documentSchema.methods.isExpired = function() {
  if (!this.expiresAt) return false;
  return Date.now() > this.expiresAt.getTime();
};

// Method to check if document can be signed
documentSchema.methods.canBeSigned = function() {
  return this.status === 'sent' && !this.isExpired();
};

// Method to get document status with expiration check
documentSchema.methods.getStatus = function() {
  if (this.status === 'sent' && this.isExpired()) {
    return 'expired';
  }
  return this.status;
};

// Pre-save middleware to update status based on expiration
documentSchema.pre('save', function(next) {
  if (this.status === 'sent' && this.isExpired()) {
    this.status = 'expired';
  }
  next();
});

// Static method to get documents by user
documentSchema.statics.findByUser = function(userId, userEmail) {
  return this.find({
    $or: [
      { senderId: userId },
      { recipientEmail: userEmail }
    ],
    isDeleted: false
  }).sort({ createdAt: -1 });
};

// Static method to get pending documents for user
documentSchema.statics.findPendingForUser = function(userEmail) {
  return this.find({
    recipientEmail: userEmail,
    status: 'sent',
    isDeleted: false,
    expiresAt: { $gt: new Date() }
  }).sort({ sentAt: -1 });
};

// Static method to get document statistics
documentSchema.statics.getStats = function(userId, userEmail) {
  return this.aggregate([
    {
      $match: {
        $or: [
          { senderId: userId },
          { recipientEmail: userEmail }
        ],
        isDeleted: false
      }
    },
    {
      $group: {
        _id: null,
        totalDocuments: { $sum: 1 },
        pendingDocuments: {
          $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
        },
        sentDocuments: {
          $sum: { $cond: [{ $eq: ['$status', 'sent'] }, 1, 0] }
        },
        signedDocuments: {
          $sum: { $cond: [{ $eq: ['$status', 'signed'] }, 1, 0] }
        },
        expiredDocuments: {
          $sum: { $cond: [{ $eq: ['$status', 'expired'] }, 1, 0] }
        }
      }
    }
  ]);
};

module.exports = mongoose.model('Document', documentSchema); 