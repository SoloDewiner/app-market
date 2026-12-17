const User = require('../models/User');

// Get user analytics for admin panel
exports.getAnalytics = async (req, res) => {
  try {
    // Get time range from query parameter (default to 'month')
    const range = req.query.range || 'month';
    
    // Calculate date range
    const now = new Date();
    let startDate;
    
    switch(range) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(0); // All time
    }
    
    // Get total counts
    const [totalUsers, totalAdmins, activeUsers, inactiveUsers, newUsers, twoFactorUsers] = await Promise.all([
      User.countDocuments({ roles: { $nin: ['admin', 'owner'] } }),
      User.countDocuments({ roles: 'admin' }),
      User.countDocuments({ roles: { $nin: ['admin', 'owner'] }, isActive: true }),
      User.countDocuments({ roles: { $nin: ['admin', 'owner'] }, isActive: false }),
      User.countDocuments({ 
        roles: { $nin: ['admin', 'owner'] },
        createdAt: { $gte: startDate }
      }),
      User.countDocuments({
        twoFactorEnabled: true
      })
    ]);
    
    // Get growth data for chart
    const growthData = await getGrowthData(startDate, now);
    
    // Get recent activity
    const recentUsers = await User.find({ roles: { $nin: ['admin', 'owner'] } })
      .select('email displayName createdAt isActive profilePicture selectedIcon')
      .sort({ createdAt: -1 })
      .limit(5);
    
    const recentAdmins = await User.find({ roles: 'admin' })
      .select('email displayName createdAt adminActive profilePicture selectedIcon')
      .sort({ createdAt: -1 })
      .limit(5);
    
    res.json({
      stats: {
        totalUsers,
        totalAdmins,
        activeUsers,
        inactiveUsers,
        newUsers,
        twoFactorUsers,
        growthRate: calculateGrowthRate(growthData)
      },
      growthData,
      recentActivity: {
        users: recentUsers,
        admins: recentAdmins
      }
    });
  } catch (error) {
    console.error('Error fetching analytics:', error);
    res.status(500).json({
      error: 'Failed to fetch analytics data.'
    });
  }
};

// Helper function to get growth data for charts
async function getGrowthData(startDate, endDate) {
  const daysDiff = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
  const interval = daysDiff > 365 ? 'month' : daysDiff > 30 ? 'week' : 'day';
  
  const pipeline = [
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        roles: { $nin: ['owner'] }
      }
    },
    {
      $group: {
        _id: {
          $dateToString: {
            format: interval === 'month' ? '%Y-%m' : interval === 'week' ? '%Y-%U' : '%Y-%m-%d',
            date: '$createdAt'
          }
        },
        users: {
          $sum: {
            $cond: [{ $in: ['user', '$roles'] }, 1, 0]
          }
        },
        admins: {
          $sum: {
            $cond: [{ $in: ['admin', '$roles'] }, 1, 0]
          }
        }
      }
    },
    {
      $sort: { _id: 1 }
    }
  ];
  
  const results = await User.aggregate(pipeline);
  
  return results.map(r => ({
    period: r._id,
    users: r.users,
    admins: r.admins,
    total: r.users + r.admins
  }));
}

// Helper function to calculate growth rate
function calculateGrowthRate(growthData) {
  if (!growthData || growthData.length < 2) return 0;
  
  const firstPeriod = growthData[0].total;
  const lastPeriod = growthData[growthData.length - 1].total;
  
  if (firstPeriod === 0) return 100;
  
  return Math.round(((lastPeriod - firstPeriod) / firstPeriod) * 100);
}
