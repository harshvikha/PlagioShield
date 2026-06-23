const CheckResult = require('../models/CheckResult');

exports.getHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const mode = req.query.mode;

    const query = { user: req.user._id };
    if (mode && ['standard', 'research', 'github'].includes(mode)) query.mode = mode;

    const total = await CheckResult.countDocuments(query);
    const results = await CheckResult.find(query)
      .select('-pairResults.matchedKgrams -pairResults.matchingSegments')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({
      success: true,
      data: results,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getCheckById = async (req, res) => {
  try {
    const result = await CheckResult.findOne({ _id: req.params.id, user: req.user._id });
    if (!result) return res.status(404).json({ success: false, message: 'Check result not found' });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteCheck = async (req, res) => {
  try {
    const result = await CheckResult.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!result) return res.status(404).json({ success: false, message: 'Check result not found' });
    res.json({ success: true, message: 'Check result deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const [total, byMode, avgSimilarity] = await Promise.all([
      CheckResult.countDocuments({ user: userId }),
      CheckResult.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$mode', count: { $sum: 1 } } }
      ]),
      CheckResult.aggregate([
        { $match: { user: userId } },
        { $group: { _id: null, avg: { $avg: '$highestSimilarity' } } }
      ])
    ]);

    res.json({
      success: true,
      data: {
        total,
        byMode: byMode.reduce((acc, m) => { acc[m._id] = m.count; return acc; }, {}),
        averageSimilarity: avgSimilarity[0]?.avg?.toFixed(1) || 0
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
