import Application, { applicationStatuses } from "../models/Application.js";

export async function getOverview(_req, res) {
  const now = new Date();
  const firstMonth = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1)
  );
  const monthKeys = Array.from({ length: 6 }, (_value, index) => {
    const month = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1)
    );
    return month.toISOString().slice(0, 7);
  });

  const [summary] = await Application.aggregate([
    {
      $facet: {
        total: [{ $count: "count" }],
        statuses: [
          { $group: { _id: "$status", count: { $sum: 1 } } }
        ],
        interviews: [
          {
            $project: {
              count: { $size: { $ifNull: ["$interviews", []] } }
            }
          },
          { $group: { _id: null, count: { $sum: "$count" } } }
        ],
        monthly: [
          { $match: { appliedAt: { $gte: firstMonth } } },
          {
            $group: {
              _id: {
                $dateToString: {
                  format: "%Y-%m",
                  date: "$appliedAt",
                  timezone: "UTC"
                }
              },
              count: { $sum: 1 }
            }
          },
          { $sort: { _id: 1 } }
        ]
      }
    }
  ]).option({ maxTimeMS: 2000 });

  const statusCounts = new Map(
    (summary?.statuses ?? []).map(({ _id, count }) => [_id, count])
  );
  const monthlyCounts = new Map(
    (summary?.monthly ?? []).map(({ _id, count }) => [_id, count])
  );
  const totalApplications = summary?.total?.[0]?.count ?? 0;

  res.json({
    data: {
      totalApplications,
      shortlisted: statusCounts.get("Interviewing") ?? 0,
      interviews: summary?.interviews?.[0]?.count ?? 0,
      offers: statusCounts.get("Offer") ?? 0,
      rejected: statusCounts.get("Rejected") ?? 0,
      statusBreakdown: applicationStatuses.map((status) => ({
        status,
        count: statusCounts.get(status) ?? 0
      })),
      monthlyApplications: monthKeys.map((month) => ({
        month,
        count: monthlyCounts.get(month) ?? 0
      }))
    }
  });
}
