import { useState, useEffect } from 'react';
import { getDashboardSummary, getExpiringSoon } from '../api/dashboard';

const statusColors = {
  raw: 'bg-yellow-100 text-yellow-800',
  wip: 'bg-blue-100 text-blue-800',
  finished: 'bg-green-100 text-green-800',
};

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [expiring, setExpiring] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getDashboardSummary(), getExpiringSoon()])
      .then(([s, e]) => {
        setSummary(s);
        setExpiring(e);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  const cards = [
    { label: 'Total Items', value: summary?.total_items || 0, color: 'bg-blue-500' },
    { label: 'Total Stock', value: summary?.total_inventory_quantity?.toFixed(0) || 0, color: 'bg-green-500' },
    { label: 'Locations', value: summary?.total_locations || 0, color: 'bg-purple-500' },
    { label: 'Expiring Soon', value: summary?.expiring_soon_count || 0, color: 'bg-red-500' },
    { label: 'Pending Shipments', value: summary?.pending_shipments || 0, color: 'bg-amber-500' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Overview of your warehouse operations</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {cards.map((card) => (
          <div key={card.label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{card.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg ${card.color} opacity-20`} />
            </div>
          </div>
        ))}
      </div>

      {/* Status breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Inventory by Status</h2>
          <div className="space-y-3">
            {[
              { label: 'Raw Materials', count: summary?.raw_count || 0, color: 'bg-yellow-400' },
              { label: 'Work in Progress', count: summary?.wip_count || 0, color: 'bg-blue-400' },
              { label: 'Finished Goods', count: summary?.finished_count || 0, color: 'bg-green-400' },
            ].map((item) => {
              const total = (summary?.raw_count || 0) + (summary?.wip_count || 0) + (summary?.finished_count || 0);
              const pct = total > 0 ? (item.count / total) * 100 : 0;
              return (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600">{item.label}</span>
                    <span className="font-medium">{item.count}</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2">
                    <div
                      className={`${item.color} h-2 rounded-full transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Expiring soon */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">⚠️ Expiring Soon</h2>
          {expiring.length === 0 ? (
            <p className="text-gray-500 text-sm">No items expiring soon.</p>
          ) : (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {expiring.map((item) => (
                <div
                  key={item.inventory_id}
                  className="flex items-center justify-between p-3 bg-red-50 rounded-lg border border-red-100"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{item.item_name}</p>
                    <p className="text-xs text-gray-500">
                      Lot: {item.lot_number} · {item.location_path}
                    </p>
                  </div>
                  <div className="text-right flex-shrink-0 ml-3">
                    <p className="text-sm font-semibold text-red-600">
                      {item.days_remaining}d
                    </p>
                    <p className="text-xs text-gray-500">{item.expiration_date}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
