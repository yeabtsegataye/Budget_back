const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/auth');
const LentMoney = require('../models/LentMoney');

router.use(verifyToken);

function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function deriveRepayment(amount, repaid, status) {
  const total = Math.max(0, Number(amount) || 0);
  let repaidAmount = Math.max(0, Number(repaid) || 0);
  if (status === 'repaid') repaidAmount = total;
  repaidAmount = Math.min(total, repaidAmount);
  return {
    repaidAmount,
    status: repaidAmount >= total ? 'repaid' : repaidAmount > 0 ? 'partial' : 'pending',
  };
}

function serialize(doc) {
  const obj = doc.toObject();
  return {
    ...obj,
    remaining: Math.max(0, (obj.amount || 0) - (obj.repaidAmount || 0)),
    isOverdue: obj.status !== 'repaid' && !!obj.dueDate && new Date(obj.dueDate) < new Date(),
  };
}

// GET /api/lent/:uid
router.get('/:uid', async (req, res) => {
  try {
    const { uid } = req.params;
    if (req.user.uid !== uid) return res.status(403).json({ error: 'Forbidden' });
    const records = await LentMoney.find({ uid }).sort({ createdAt: -1 });
    res.json(records.map(serialize));
  } catch (e) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/lent
router.post('/', async (req, res) => {
  try {
    const {
      uid, personName, amount, lentDate, dueDate, repaidAmount,
      status, note, color, reminderEnabled, reminderDate, clientId
    } = req.body;
    if (req.user.uid !== uid) return res.status(403).json({ error: 'Forbidden' });
    if (!personName || !amount || Number(amount) <= 0) {
      return res.status(400).json({ error: 'personName and a positive amount are required' });
    }

    if (clientId) {
      const existing = await LentMoney.findOne({ uid, clientId });
      if (existing) return res.json(serialize(existing));
    }

    const total = Number(amount);
    const repayment = deriveRepayment(total, repaidAmount, status);
    const record = new LentMoney({
      uid,
      personName: String(personName).trim(),
      amount: total,
      lentDate: parseDate(lentDate) || new Date(),
      dueDate: parseDate(dueDate),
      repaidAmount: repayment.repaidAmount,
      status: repayment.status,
      note: note || '',
      color: color || '#6366f1',
      reminderEnabled: reminderEnabled !== false,
      reminderDate: parseDate(reminderDate),
      clientId: clientId || null,
    });
    await record.save();
    res.status(201).json(serialize(record));
  } catch (e) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/lent/:id
router.put('/:id', async (req, res) => {
  try {
    const record = await LentMoney.findById(req.params.id);
    if (!record) return res.status(404).json({ error: 'Not found' });
    if (record.uid !== req.user.uid) return res.status(403).json({ error: 'Forbidden' });

    const {
      personName, amount, lentDate, dueDate, repaidAmount,
      status, note, color, reminderEnabled, reminderDate
    } = req.body;

    if (personName !== undefined) record.personName = String(personName).trim();
    if (amount !== undefined) record.amount = Number(amount);
    if (lentDate !== undefined) record.lentDate = parseDate(lentDate) || record.lentDate;
    if (dueDate !== undefined) record.dueDate = parseDate(dueDate);
    if (note !== undefined) record.note = note;
    if (color !== undefined) record.color = color;
    if (reminderEnabled !== undefined) record.reminderEnabled = reminderEnabled !== false;
    if (reminderDate !== undefined) record.reminderDate = parseDate(reminderDate);

    const repayment = deriveRepayment(record.amount, repaidAmount ?? record.repaidAmount, status);
    record.repaidAmount = repayment.repaidAmount;
    record.status = repayment.status;

    await record.save();
    res.json(serialize(record));
  } catch (e) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/lent/:id
router.delete('/:id', async (req, res) => {
  try {
    const record = await LentMoney.findById(req.params.id);
    if (!record) return res.status(404).json({ error: 'Not found' });
    if (record.uid !== req.user.uid) return res.status(403).json({ error: 'Forbidden' });
    await LentMoney.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (e) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
