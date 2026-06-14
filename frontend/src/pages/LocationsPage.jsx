import { useState, useEffect } from 'react';
import { getLocations, createLocation, updateLocation, deleteLocation } from '../api/locations';

export default function LocationsPage() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ aisle: '', rack: '', shelf: '', bin: '', barcode: '', description: '' });

  const load = () => {
    setLoading(true);
    getLocations({ search }).then(setLocations).catch(console.error).finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [search]);

  const openCreate = () => {
    setEditing(null);
    setForm({ aisle: '', rack: '', shelf: '', bin: '', barcode: '', description: '' });
    setShowModal(true);
  };

  const openEdit = (loc) => {
    setEditing(loc);
    setForm({ aisle: loc.aisle, rack: loc.rack, shelf: loc.shelf, bin: loc.bin, barcode: loc.barcode || '', description: loc.description });
    setShowModal(true);
  };

  const handleSave = async () => {
    try {
      if (editing) {
        await updateLocation(editing.id, form);
      } else {
        await createLocation(form);
      }
      setShowModal(false);
      load();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error saving location');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this location?')) return;
    try {
      await deleteLocation(id);
      load();
    } catch (err) {
      alert(err.response?.data?.detail || 'Error deleting location');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Locations</h1>
          <p className="text-gray-500 mt-1">Manage warehouse storage locations</p>
        </div>
        <button onClick={openCreate} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
          + New Location
        </button>
      </div>

      <input
        type="text"
        placeholder="Search by aisle, rack, shelf, or barcode..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-md px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
      />

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Aisle</th>
                <th className="text-left px-4 py-3 font-medium">Rack</th>
                <th className="text-left px-4 py-3 font-medium">Shelf</th>
                <th className="text-left px-4 py-3 font-medium">Bin</th>
                <th className="text-left px-4 py-3 font-medium">Barcode</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-500">Loading...</td></tr>
              ) : locations.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-8 text-gray-500">No locations found</td></tr>
              ) : locations.map((loc) => (
                <tr key={loc.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{loc.aisle}</td>
                  <td className="px-4 py-3">{loc.rack}</td>
                  <td className="px-4 py-3">{loc.shelf}</td>
                  <td className="px-4 py-3 text-gray-500">{loc.bin || '—'}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{loc.barcode || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => openEdit(loc)} className="text-blue-600 hover:text-blue-800 text-xs font-medium mr-3">Edit</button>
                    <button onClick={() => handleDelete(loc.id)} className="text-red-600 hover:text-red-800 text-xs font-medium">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold">{editing ? 'Edit Location' : 'New Location'}</h2>
            {['aisle', 'rack', 'shelf', 'bin', 'barcode', 'description'].map((field) => (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 mb-1 capitalize">{field}</label>
                <input type="text" value={form[field]} onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm" />
              </div>
            ))}
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
              <button onClick={handleSave} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
