const mongoose = require('mongoose');

const lentMoneySchema = new mongoose.Schema({
  uid: { type: String, required: true },
  personName: { type: String, required: true, trim: true },
  amount: { type: Number, required: true, min: 0 },
  lentDate: { type: Date, default: Date.now },
  dueDate: { type: Date, default: null },
  repaidAmount: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: ['pending', 'partial', 'repaid'], default: 'pending' },
  note: { type: String, default: '' },
  color: { type: String, default: '#6366f1' },
  reminderEnabled: { type: Boolean, default: true },
  reminderDate: { type: Date, default: null },
  // Client-generated id used to make offline/retried creates idempotent.
  clientId: { type: String, default: null },
}, { timestamps: true });

lentMoneySchema.index({ uid: 1 });
lentMoneySchema.index({ uid: 1, clientId: 1 });

module.exports = mongoose.model('LentMoney', lentMoneySchema);
