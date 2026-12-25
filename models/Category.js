const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  uid: { type: String, required: true },
  name: { type: String, required: true },
  icon: { type: String, required: true },
  color: { type: String, required: true },
  isDefault: { type: Boolean, default: false },
  type: { type: String, enum: ['income', 'expense'], required: true },
  budgetLimit: { type: Number, default: null },
  // Client-generated id used to make offline/retried creates idempotent.
  clientId: { type: String, default: null }
});

// Indexes
categorySchema.index({ uid: 1, type: 1 });
categorySchema.index({ uid: 1, clientId: 1 });

module.exports = mongoose.model('Category', categorySchema);