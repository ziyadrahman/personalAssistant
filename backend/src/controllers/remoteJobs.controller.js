const asyncWrapper = require('../utils/asyncWrapper');

/**
 * @desc    Get Remote Jobs from Jobicy API
 * @route   GET /api/v1/remote-jobs
 * @access  Public / Private
 */
const getRemoteJobs = asyncWrapper(async (req, res) => {
  const { count, geo, industry, tag } = req.query;

  const params = new URLSearchParams();
  if (count) params.append('count', count.toString());
  if (geo) params.append('geo', geo.toString());
  if (industry) params.append('industry', industry.toString());
  if (tag) params.append('tag', tag.toString());

  const queryString = params.toString() ? `?${params.toString()}` : '';
  const targetUrl = `https://jobicy.com/api/v2/remote-jobs${queryString}`;

  try {
    const apiRes = await fetch(targetUrl, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'PersonalTaskPlanner/1.0'
      }
    });

    if (!apiRes.ok) {
      return res.status(apiRes.status).json({
        success: false,
        error: { message: `Jobicy API responded with status ${apiRes.status}` }
      });
    }

    const data = await apiRes.json();
    return res.status(200).json({
      success: true,
      data
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: { message: err.message || 'Failed to fetch jobs from Jobicy API' }
    });
  }
});

module.exports = {
  getRemoteJobs
};
