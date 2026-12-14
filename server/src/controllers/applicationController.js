const Application = require('../models/Application');
const { STATUSES } = require('../models/Application');

// Escape user input before putting it in a RegExp (prevents regex injection / crashes on "(" etc.)
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const notFoundError = () => {
  const err = new Error('Application not found');
  err.statusCode = 404;
  return err;
};

// Only these fields can be written by the client
const pickFields = (body) => {
  const allowed = ['company', 'role', 'status', 'appliedDate', 'nextDate', 'package', 'notes'];
  return Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)));
};

// GET /api/applications?status=&search=
exports.list = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [{ company: rx }, { role: rx }];
    }
    const data = await Application.find(filter).sort({ appliedDate: -1, createdAt: -1 });
    res.json({ success: true, count: data.length, data });
  } catch (err) {
    next(err);
  }
};

// GET /api/applications/stats
exports.stats = async (req, res, next) => {
  try {
    const grouped = await Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
    const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
    grouped.forEach((g) => { byStatus[g._id] = g.count; });

    const now = new Date();
    const weekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const upcoming = await Application.countDocuments({
      nextDate: { $gte: now, $lte: weekAhead },
      status: { $nin: ['Offer', 'Rejected'] },
    });

    const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
    res.json({ success: true, data: { total, byStatus, upcomingThisWeek: upcoming } });
  } catch (err) {
    next(err);
  }
};

// GET /api/applications/:id
exports.getOne = async (req, res, next) => {
  try {
    const app = await Application.findById(req.params.id);
    if (!app) throw notFoundError();
    res.json({ success: true, data: app });
  } catch (err) {
    next(err);
  }
};

// POST /api/applications
exports.create = async (req, res, next) => {
  try {
    const app = await Application.create(pickFields(req.body));
    res.status(201).json({ success: true, data: app });
  } catch (err) {
    next(err);
  }
};

// PUT /api/applications/:id
exports.update = async (req, res, next) => {
  try {
    const app = await Application.findByIdAndUpdate(req.params.id, pickFields(req.body), {
      new: true,
      runValidators: true,
    });
    if (!app) throw notFoundError();
    res.json({ success: true, data: app });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/applications/:id
exports.remove = async (req, res, next) => {
  try {
    const app = await Application.findByIdAndDelete(req.params.id);
    if (!app) throw notFoundError();
    res.json({ success: true, message: 'Application deleted', data: { id: app._id } });
  } catch (err) {
    next(err);
  }
};
