import { useState, useEffect } from 'react';
import { getShipments, getNextOut, createShipment, markShipped } from '../api/shipments';

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState([]);
  const [nextOut, setNextOut] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('shipments');
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ order_reference: '', notes: '', selected: [] });

  const load = () => {
    setLoading(true);
    Promise.all([getShipments(), getNextOut()])
      .then(([s, n]) => { setShipments(s); setNextOut(n); })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const toggleSelect = (id) => {
    setCreateForm((f) => ({
      ...f,
      selected: f.selected.includes(id)
        ? f.selected.filter((x) => x !== id)
        : [...f.selected, id],
    }));
  };

  const handleCreate = async () => {
    if (createForm.selected.length === 0) return alert('Select at least one item');
    try {
      const items = createForm.selected.map((id) => {
        const inv = nextOut.find((n) => n.inventory_id === id);
        return { inventory_id: id, quantity: inv.quantity };
      });
      await createShipment({
        order_reference: createForm.order_reference,
        notes: createForm.notes,
        items,
      });
      setShowCreate(false);
      setCreateForm({ order_reference: '', notes: '', selected: [] });
      load();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error creating shipment');
    }
  };

  const handleShip = async (id) => {
    if (!confirm('Mark this shipment as shipped?')) return;
    try {
      await markShipped(id);
      load();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error marking shipment');
    }
  };

  const daysColor = (d) => {
    if (d === null || d === undefined) return 'text-gray-500';
    if (d <= 0) return 'text-red-600 font-bold';
    if (d <= 30) return 'text-amber-600 font-medium';
    return 'text-green-600';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Shipments</h1>
          <p className="text-gray-500 mt-1">Manage outbound shipments</p>
        </div>
        <button onClick={() => setShowCreate(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
          + New Shipment
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit">
        <button onClick={() => setTab('shipments')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${tab === 'shipments' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
          Shipments
        </button>
        <button onClick={() => setTab('nextout')}
          className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${tab === 'nextout' ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
          Next Out (FIFO)
        </button>
      </div>

      {tab === 'shipments' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">#</th>
                  <th className="text-left px-4 py-3 font-medium">Order Ref</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-left px-4 py-3 font-medium">Items</th>
                  <th className="text-left px-4 py-3 font-medium">Created</th>
                  <th className="text-right px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr><td colSpan={6} className="text-center py-8 text-gray-500">Loading...</td></tr>
                ) : shipments.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-8 text-gray-500">No shipments yet</td></tr>
                ) : shipments.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs">#{s.id}</td>
                    <td className="px-4 py-3 font-medium">{s.order_reference || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                        s.status === 'shipped' ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'
                      }`}>{s.status}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs text-gray-600 space-y-0.5">
                        {s.items?.map((i) => (
                          <div key={i.id}>{i.item_name} × {i.quantity}</div>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-500">
                      {new Date(s.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {s.status === 'pending' && (
                        <button onClick={() => handleShip(s.id)}
                          className="text-green-600 hover:text-green-800 text-xs font-medium">Mark Shipped</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'nextout' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Item</th>
                  <th className="text-left px-4 py-3 font-medium">SKU</th>
                  <th className="text-right px-4 py-3 font-medium">Qty</th>
                  <th className="text-left px-4 py-3 font-medium">Lot</th>
                  <th className="text-left px-4 py-3 font-medium">Location</th>
                  <th className="text-left px-4 py-3 font-medium">Expires</th>
                  <th className="text-right px-4 py-3 font-medium">Days Left</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {nextOut.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-8 text-gray-500">No items ready to ship</td></tr>
                ) : nextOut.map((n) => (
                  <tr key={n.inventory_id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900">{n.item_name}</td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{n.item_sku}</td>
                    <td className="px-4 py-3 text-right font-semibold">{n.quantity}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{n.lot_number || '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{n.location_path}</td>
                    <td className="px-4 py-3 text-xs">{n.expiration_date || '—'}</td>
                    <td className={`px-4 py-3 text-right text-sm ${daysColor(n.days_until_expiry)}`}>
                      {n.days_until_expiry !== null ? `${n.days_until_expiry}d` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Shipment Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold">New Shipment</h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Order Reference</label>
              <input type="text" value={createForm.order_reference}
                onChange={(e) => setCreateForm({ ...createForm, order_reference: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <input type="text" value={createForm.notes}
                onChange={(e) => setCreateForm({ ...createForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Items to Ship (FIFO order)</label>
              <div className="max-h-60 overflow-y-auto border border-gray-200 rounded-lg divide-y">
                {nextOut.map((n) => (
                  <label key={n.inventory_id}
                    className={`flex items-center gap-3 px-4 py-2.5 cursor-pointer hover:bg-gray-50 ${
                      createForm.selected.includes(n.inventory_id) ? 'bg-blue-50' : ''
                    }`}>
                    <input type="checkbox" checked={createForm.selected.includes(n.inventory_id)}
                      onChange={() => toggleSelect(n.inventory_id)} className="rounded" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{n.item_name}</p>
                      <p className="text-xs text-gray-500">
                        {n.item_sku} · Lot: {n.lot_number} · Qty: {n.quantity}
                        {n.expiration_date ? ` · Exp: ${n.expiration_date}` : ''}
                      </p>
                    </div>
                    <span className={`text-xs font-medium ${daysColor(n.days_until_expiry)}`}>
                      {n.days_until_expiry !== null ? `${n.days_until_expiry}d` : ''}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowCreate(false)}
                className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleCreate}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                Create Shipment ({createForm.selected.length} items)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
