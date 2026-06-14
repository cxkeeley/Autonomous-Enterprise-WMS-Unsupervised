import { useState, useEffect } from 'react';
import { getInventory, createInventory, updateInventory, moveInventory, deleteInventory } from '../api/inventory';
import { getItems } from '../api/items';
import { getLocations } from '../api/locations';

const statusBadge = (s) => {
  const m = { raw: 'bg-yellow-100 text-yellow-800', wip: 'bg-blue-100 text-blue-800', finished: 'bg-green-100 text-green-800' };
  return m[s] || 'bg-gray-100 text-gray-600';
};

export default function InventoryPage() {
  const [records, setRecords] = useState([]);
  const [items, setItems] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [showMove, setShowMove] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ item_id: '', location_id: '', quantity: '', lot_number: '', expiration_date: '', status: 'finished' });
  const [moveForm, setMoveForm] = useState({ to_location_id: '', quantity: '', notes: '' });

  const load = () => {
    setLoading(true);
    Promise.all([
      getInventory({ search, status: statusFilter }),
      getItems(),
      getLocations(),
    ]).then(([r, i, l]) => {
      setRecords(r);
      setItems(i);
      setLocations(l);
    }).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({ item_id: '', location_id: '', quantity: '', lot_number: '', expiration_date: '', status: 'finished' });
    setShowModal(true);
  };

  const openEdit = (rec) => {
    setEditing(rec);
    setForm({ item_id: rec.item_id, location_id: rec.location_id, quantity: rec.quantity, lot_number: rec.lot_number, expiration_date: rec.expiration_date || '', status: rec.status });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      const payload = { ...form, quantity: parseFloat(form.quantity), item_id: parseInt(form.item_id), location_id: parseInt(form.location_id) };
      if (editing) {
        await updateInventory(editing.id, payload);
      } else {
        await createInventory(payload);
      }
      setShowModal(false);
      load();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error saving inventory');
    }
  };

  const handleMove = async () => {
    if (!showMove) return;
    try {
      await moveInventory(showMove.id, { ...moveForm, quantity: parseFloat(moveForm.quantity) });
      setShowMove(null);
      load();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error moving inventory');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this inventory record?')) return;
    try {
      await deleteInventory(id);
      load();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error deleting inventory');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
          <p className="text-gray-500 mt-1">Track stock levels and locations</p>
        </div>
        <button onClick={openCreate} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
          + Add Stock
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input type="text" placeholder="Search by item name or SKU..." value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm">
          <option value="">All Status</option>
          <option value="raw">Raw</option>
          <option value="wip">WIP</option>
          <option value="finished">Finished</option>
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Item</th>
                <th className="text-left px-4 py-3 font-medium">SKU</th>
                <th className="text-right px-4 py-3 font-medium">Qty</th>
                <th className="text-left px-4 py-3 font-medium">Location</th>
                <th className="text-left px-4 py-3 font-medium">Lot #</th>
                <th className="text-left px-4 py-3 font-medium">Expires</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-500">Loading...</td></tr>
              ) : records.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-gray-500">No inventory records</td></tr>
              ) : records.map((r) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{r.item_name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{r.item_sku}</td>
                  <td className="px-4 py-3 text-right font-semibold">{r.quantity}</td>
                  <td className="px-4 py-3 text-gray-600">{r.location_path}</td>
                  <td className="px-4 py-3 text-xs text-gray-500">{r.lot_number || '—'}</td>
                  <td className="px-4 py-3">
                    {r.expiration_date ? (
                      <span className={new Date(r.expiration_date) < new Date() ? 'text-red-600 font-medium' : 'text-gray-600'}>
                        {r.expiration_date}
                      </span>
                    ) : '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${statusBadge(r.status)}`}>{r.status}</span>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button onClick={() => { setShowMove(r); setMoveForm({ to_location_id: '', quantity: r.quantity, notes: '' }); }}
                      className="text-green-600 hover:text-green-800 text-xs font-medium mr-2">Move</button>
                    <button onClick={() => openEdit(r)} className="text-blue-600 hover:text-blue-800 text-xs font-medium mr-2">Edit</button>
                    <button onClick={() => handleDelete(r.id)} className="text-red-600 hover:text-red-800 text-xs font-medium">Del</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold">{editing ? 'Edit Inventory' : 'Add Stock'}</h2>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Item</label>
              <select value={form.item_id} onChange={(e) => setForm({ ...form, item_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="">Select item...</option>
                {items.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.sku})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
              <select value={form.location_id} onChange={(e) => setForm({ ...form, location_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="">Select location...</option>
                {locations.map((l) => <option key={l.id} value={l.id}>{l.aisle}-{l.rack}-{l.shelf}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
              <input type="number" step="0.01" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Lot Number</label>
              <input type="text" value={form.lot_number} onChange={(e) => setForm({ ...form, lot_number: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Expiration Date</label>
              <input type="date" value={form.expiration_date} onChange={(e) => setForm({ ...form, expiration_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="raw">Raw Material</option>
                <option value="wip">Work in Progress</option>
                <option value="finished">Finished Good</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleSave} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Move Modal */}
      {showMove && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold">Move Stock</h2>
            <p className="text-sm text-gray-500">
              Moving: <strong>{showMove.item_name}</strong> (Qty: {showMove.quantity})
            </p>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Destination</label>
              <select value={moveForm.to_location_id} onChange={(e) => setMoveForm({ ...moveForm, to_location_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm">
                <option value="">Select location...</option>
                {locations.filter((l) => l.id !== showMove.location_id).map((l) => (
                  <option key={l.id} value={l.id}>{l.aisle}-{l.rack}-{l.shelf}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity to Move</label>
              <input type="number" step="0.01" max={showMove.quantity} value={moveForm.quantity}
                onChange={(e) => setMoveForm({ ...moveForm, quantity: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <input type="text" value={moveForm.notes} onChange={(e) => setMoveForm({ ...moveForm, notes: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowMove(null)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleMove} className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700">Move</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
