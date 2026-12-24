const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 90 },
  category: { type: String, required: true, enum: ['Waste', 'Water', 'Air', 'Green Spaces', 'Other'] },
  description: { type: String, required: true, trim: true, maxlength: 700 },
  location: { type: String, required: true, trim: true, maxlength: 140 },
  photoUrl: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['Pending', 'Under Review', 'In Progress', 'Resolved'], default: 'Pending' }
}, { timestamps: true });

module.exports = mongoose.model('Report', reportSchema);