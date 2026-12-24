require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const Report = require('./models/Report');

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '1mb' }));

let memoryReports = [
  { _id: 'demo-1', title: 'Garbage accumulating near the bus stop', category: 'Waste', description: 'Several bags of mixed waste have been left beside the public bin.', location: 'Sector 4, Nerul', status: 'In Progress', photoUrl: '', createdAt: new Date(Date.now() - 86400000).toISOString() },
  { _id: 'demo-2', title: 'Water leaking from roadside pipe', category: 'Water', description: 'A continuous leak is causing water to collect along the footpath.', location: 'Palm Beach Road', status: 'Pending', photoUrl: '', createdAt: new Date(Date.now() - 3600000 * 8).toISOString() },
  { _id: 'demo-3', title: 'Damaged plants in public garden', category: 'Green Spaces', description: 'A section of the garden has damaged plants and litter.', location: 'Nerul East Garden', status: 'Resolved', photoUrl: '', createdAt: new Date(Date.now() - 86400000 * 3).toISOString() }
];
const useMongo = () => mongoose.connection.readyState === 1;
const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

app.get('/api/health', (req, res) => res.json({ status: 'ok', database: useMongo() ? 'mongodb' : 'demo-memory' }));

app.get('/api/reports', asyncRoute(async (req, res) => {
  const { q = '', category = '', status = '' } = req.query;
  let reports = useMongo()
    ? await Report.find().sort({ createdAt: -1 }).lean()
    : [...memoryReports].sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
  const term = q.toLowerCase();
  reports = reports.filter(r =>
    (!term || [r.title, r.description, r.location].some(v => v.toLowerCase().includes(term))) &&
    (!category || r.category === category) &&
    (!status || r.status === status)
  );
  res.json(reports);
}));

app.get('/api/reports/:id', asyncRoute(async (req, res) => {
  const report = useMongo() ? await Report.findById(req.params.id) : memoryReports.find(r => r._id === req.params.id);
  if (!report) return res.status(404).json({ message: 'Report not found' });
  res.json(report);
}));

app.post('/api/reports', asyncRoute(async (req, res) => {
  const { title, category, description, location, photoUrl = '' } = req.body;
  if (![title, category, description, location].every(v => typeof v === 'string' && v.trim())) {
    return res.status(400).json({ message: 'Please complete all required fields.' });
  }
  const payload = { title: title.trim(), category, description: description.trim(), location: location.trim(), photoUrl: photoUrl.trim(), status: 'Pending' };
  const report = useMongo() ? await Report.create(payload) : { ...payload, _id: `local-${Date.now()}`, createdAt: new Date().toISOString() };
  if (!useMongo()) memoryReports.unshift(report);
  res.status(201).json(report);
}));

app.patch('/api/reports/:id', asyncRoute(async (req, res) => {
  const allowed = ['Pending', 'Under Review', 'In Progress', 'Resolved'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ message: 'Invalid status.' });
  let report;
  if (useMongo()) report = await Report.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
  else {
    report = memoryReports.find(r => r._id === req.params.id);
    if (report) report.status = req.body.status;
  }
  if (!report) return res.status(404).json({ message: 'Report not found' });
  res.json(report);
}));

app.delete('/api/reports/:id', asyncRoute(async (req, res) => {
  let deleted;
  if (useMongo()) deleted = await Report.findByIdAndDelete(req.params.id);
  else {
    const index = memoryReports.findIndex(r => r._id === req.params.id);
    if (index >= 0) deleted = memoryReports.splice(index, 1)[0];
  }
  if (!deleted) return res.status(404).json({ message: 'Report not found' });
  res.json({ message: 'Report deleted' });
}));

app.get('/api/stats', asyncRoute(async (req, res) => {
  const reports = useMongo() ? await Report.find().lean() : memoryReports;
  const byCategory = {};
  reports.forEach(r => byCategory[r.category] = (byCategory[r.category] || 0) + 1);
  res.json({
    total: reports.length,
    open: reports.filter(r => r.status !== 'Resolved').length,
    resolved: reports.filter(r => r.status === 'Resolved').length,
    inProgress: reports.filter(r => r.status === 'In Progress').length,
    byCategory
  });
}));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 5000;
async function start() {
  if (process.env.MONGODB_URI) {
    try { await mongoose.connect(process.env.MONGODB_URI); console.log('Connected to MongoDB'); }
    catch (err) { console.error('MongoDB connection failed:', err.message); process.exit(1); }
  } else console.log('Starting in demo-memory mode (set MONGODB_URI for persistence).');
  app.listen(PORT, () => console.log(`GreenWatch API running on port ${PORT}`));
}
start();