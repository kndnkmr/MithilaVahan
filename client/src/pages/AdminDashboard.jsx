import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI, complaintAPI } from '../services/api';
import { getSocket } from '../services/socket';
import ImageViewer from '../components/ImageViewer';
import { PromptModal, ConfirmModal } from '../components/Modal';
import NeedsHelpTab from '../components/admin/NeedsHelpTab';
import BackupsCard from '../components/admin/BackupsCard';
import AdminNav from '../components/admin/AdminNav';
import FilterBar from '../components/admin/FilterBar';
import TidyTab from '../components/admin/TidyTab';
import FunnelTab from '../components/admin/FunnelTab';
import FindPersonTab from '../components/admin/FindPersonTab';
import EditVehicleModal from '../components/admin/EditVehicleModal';
import BookForCallerTab from '../components/admin/BookForCallerTab';
import AddVehicleModal from '../components/admin/AddVehicleModal';
import TripsTab from '../components/admin/TripsTab';
import DeletedAccountsTab from '../components/admin/DeletedAccountsTab';
import AnnouncementsTab from '../components/admin/AnnouncementsTab';

export default function AdminDashboard() {
  const [tab, setTab] = useState('drivers');
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [helpCount, setHelpCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [drivers, setDrivers] = useState([]);
  const [riders, setRiders] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [commission, setCommission] = useState(0);
  const [savingCommission, setSavingCommission] = useState(false);
  const [fareGuide, setFareGuide] = useState([]);
  const [savingFares, setSavingFares] = useState(false);
  const [expandedDriver, setExpandedDriver] = useState(null); // driver id whose details are open
  const [driverFilter, setDriverFilter] = useState('all'); // all | pending (from clicking a stat)
  const [viewer, setViewer] = useState(null); // { url, title } for the in-app image viewer
  const [respondTo, setRespondTo] = useState(null); // complaint being responded to
  const [suspendTarget, setSuspendTarget] = useState(null); // driver being (de)activated
  const [delTarget, setDelTarget] = useState(null); // { kind: 'enquiry' | 'complaint' | 'user', id, label }
  const [vehTarget, setVehTarget] = useState(null); // driver the admin is adding a vehicle for
  const [pwTarget, setPwTarget] = useState(null); // user whose password the admin is resetting
  const [pwResult, setPwResult] = useState(null); // { name, phone, password } shown once after reset

  const loadStats = () => adminAPI.stats().then((r) => setStats(r.data)).catch(() => {});
  const loadDrivers = () => adminAPI.drivers().then((r) => setDrivers(r.data.drivers)).catch(() => {});
  const loadRiders = () => adminAPI.riders().then((r) => setRiders(r.data.riders)).catch(() => {});
  const loadVehicles = () => adminAPI.vehicles().then((r) => setVehicles(r.data.vehicles)).catch(() => {});
  const loadComplaints = () => complaintAPI.all().then((r) => setComplaints(r.data.complaints)).catch(() => {});
  const loadEnquiries = () => adminAPI.enquiries().then((r) => setEnquiries(r.data.enquiries)).catch(() => {});
  const loadSettings = () =>
    adminAPI.getSettings().then((r) => {
      setCommission(r.data.settings.commissionPercent);
      setFareGuide(r.data.settings.fareGuide || []);
    }).catch(() => {});

  useEffect(() => {
    loadStats();
    loadDrivers();
    loadRiders();
    loadVehicles();
    loadComplaints();
    loadEnquiries();
    loadSettings();
    // Count of stuck trips for the tab badge; if something is stuck, open on it instead of the drivers list.
    adminAPI.needsHelp().then((r) => {
      setHelpCount(r.data.count);
      if (r.data.count > 0) setTab((t) => (t === 'drivers' ? 'help' : t));
    }).catch(() => {});

    // Live SOS alerts — a raised SOS is the one thing an admin must not miss.
    const socket = getSocket();
    if (socket) {
      const onSos = ({ riderName, city }) => {
        toast.error(`🚨 SOS: ${riderName} in ${city}. Contact them immediately.`, { duration: 15000 });
      };
      // A visitor just sent an enquiry or a complaint: show it and refresh the lists and counts.
      const onQuery = ({ kind, title, body }) => {
        toast(`${kind === 'complaint' ? '📩' : '🔔'} ${title}: ${body}`, { duration: 10000 });
        loadStats();
        loadEnquiries();
        loadComplaints();
      };
      socket.on('trip:sos', onSos);
      socket.on('admin:query', onQuery);
      return () => { socket.off('trip:sos', onSos); socket.off('admin:query', onQuery); };
    }
  }, []);

  const saveCommission = async () => {
    setSavingCommission(true);
    try {
      const res = await adminAPI.updateSettings(Number(commission));
      setCommission(res.data.settings.commissionPercent);
      toast.success('Commission updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setSavingCommission(false);
    }
  };

  const updateFareRow = (i, field, value) => {
    setFareGuide((prev) => prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)));
  };

  const saveFares = async () => {
    setSavingFares(true);
    try {
      const cleaned = fareGuide.map((r) => ({
        label: r.label,
        vehicleType: r.vehicleType,
        baseFare: Number(r.baseFare) || 0,
        perKm: Number(r.perKm) || 0,
        perDay: Number(r.perDay) || 0,
      }));
      const res = await adminAPI.updateSettings({ fareGuide: cleaned });
      setFareGuide(res.data.settings.fareGuide || []);
      toast.success('Fare guide updated');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally {
      setSavingFares(false);
    }
  };

  const doDelete = async () => {
    const t = delTarget;
    setDelTarget(null);
    try {
      const call = { enquiry: adminAPI.deleteEnquiry, complaint: adminAPI.deleteComplaint, user: adminAPI.deleteUser }[t.kind];
      const r = await call(t.id);
      toast.success(r.data.message);
      loadStats(); loadEnquiries(); loadComplaints(); loadDrivers(); loadRiders(); loadVehicles();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete');
    }
  };
  const doRespond = async (values) => {
    const c = respondTo;
    setRespondTo(null);
    try {
      await complaintAPI.update(c._id, { adminResponse: values.response, status: 'resolved' });
      toast.success('Response sent');
      loadComplaints();
      loadStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const setComplaintStatus = async (id, status) => {
    try {
      await complaintAPI.update(id, { status });
      toast.success(`Marked ${status}`);
      loadComplaints();
      loadStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const setEnquiryStatus = async (id, status) => {
    try {
      await adminAPI.updateEnquiry(id, { status });
      toast.success(`Marked ${status}`);
      loadEnquiries();
      loadStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const setDriverStatus = async (id, status) => {
    try {
      await adminAPI.setDriverStatus(id, status);
      toast.success(`Driver ${status}`);
      loadDrivers();
      loadStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const doResetPassword = async () => {
    const target = pwTarget;
    setPwTarget(null);
    if (!target) return;
    try {
      const res = await adminAPI.resetPassword(target._id);
      setPwResult({ name: res.data.name || target.name, phone: res.data.phone || target.phone, password: res.data.password });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not reset password');
    }
  };

  const doSuspension = async () => {
    const target = suspendTarget;
    setSuspendTarget(null);
    if (!target) return;
    try {
      await adminAPI.setSuspension(target._id, !target.isSuspended);
      toast.success(target.isSuspended ? 'Account reactivated' : 'Account deactivated');
      loadDrivers();
      loadRiders();
      loadStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const setVehicleStatus = async (id, status, v) => {
    // Riders trust listings with real photos; a car shown with only a drawing gets far fewer bookings.
    if (status === 'approved' && v && !(v.photos && v.photos.length)) {
      if (!window.confirm(`${v.model} has no photos. Riders will see a drawing instead. Approve anyway? (You can ask the owner on WhatsApp to add photos.)`)) return;
    }
    try {
      await adminAPI.setVehicleStatus(id, status);
      toast.success(`Vehicle ${status}`);
      loadVehicles();
      loadStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  const StatusBadge = ({ status }) => (
    <span className={`text-xs px-2 py-0.5 rounded-full ${
      status === 'approved' ? 'bg-green-100 text-green-700'
        : status === 'rejected' ? 'bg-red-100 text-red-700'
        : 'bg-yellow-100 text-yellow-700'
    }`}>{status}</span>
  );

  // ---- Search and filters for each list (all client-side: the lists are small) ----
  const [fq, setFq] = useState({ drivers: '', riders: '', vehicles: '', complaints: '', enquiries: '' });
  const [fc, setFc] = useState({ riders: 'all', vehicles: 'all', complaints: 'all', enquiries: 'all' });
  const setQ = (k) => (v) => setFq((x) => ({ ...x, [k]: v }));
  const setChip = (k) => (v) => setFc((x) => ({ ...x, [k]: v }));
  const has = (hay, q) => !q.trim() || String(hay || '').toLowerCase().includes(q.trim().toLowerCase());
  const chipsFor = (list, defs) => defs.map(([key, label, test]) => ({ key, label, count: key === 'all' ? list.length : list.filter(test).length }));
  const testFor = (defs, key) => (defs.find((d) => d[0] === key) || defs[0])[2];

  const DRIVER_DEFS = [['all', 'All', () => true], ['pending', 'Pending', (d) => d.driverStatus === 'pending'], ['approved', 'Approved', (d) => d.driverStatus === 'approved'],
    ['rejected', 'Rejected', (d) => d.driverStatus === 'rejected'], ['deactivated', 'Deactivated', (d) => d.isSuspended]];
  const RIDER_DEFS = [['all', 'All', () => true], ['active', 'Active', (r) => !r.isSuspended], ['deactivated', 'Deactivated', (r) => r.isSuspended]];
  const VEHICLE_DEFS = [['all', 'All', () => true], ['pending', 'Pending', (v) => v.approvalStatus === 'pending'], ['approved', 'Approved', (v) => v.approvalStatus === 'approved'],
    ['rejected', 'Rejected', (v) => v.approvalStatus === 'rejected']];
  const COMPLAINT_DEFS = [['all', 'All', () => true], ['open', 'Open', (c) => c.status === 'open'], ['in-progress', 'In progress', (c) => c.status === 'in-progress'], ['resolved', 'Resolved', (c) => c.status === 'resolved']];
  const ENQUIRY_DEFS = [['all', 'All', () => true], ['new', 'New', (e) => e.status === 'new'], ['contacted', 'Contacted', (e) => e.status === 'contacted'], ['closed', 'Closed', (e) => e.status === 'closed']];

  const visibleDrivers = drivers.filter((d) => testFor(DRIVER_DEFS, driverFilter)(d) && has(`${d.name} ${d.phone} ${d.city}`, fq.drivers));
  const visibleRiders = riders.filter((r) => testFor(RIDER_DEFS, fc.riders)(r) && has(`${r.name} ${r.phone} ${r.city}`, fq.riders));
  const visibleVehicles = vehicles.filter((v) => testFor(VEHICLE_DEFS, fc.vehicles)(v) && has(`${v.type} ${v.model} ${v.registrationNumber} ${v.city} ${v.owner?.name}`, fq.vehicles));
  const visibleComplaints = complaints.filter((c) => testFor(COMPLAINT_DEFS, fc.complaints)(c) && has(`${c.subject} ${c.message}`, fq.complaints));
  const visibleEnquiries = enquiries.filter((e) => testFor(ENQUIRY_DEFS, fc.enquiries)(e) && has(`${e.name} ${e.phone} ${e.type} ${e.city} ${e.details}`, fq.enquiries));
  // A registration number listed more than once (not counting rejected ones) is probably a double submission.
  const regCount = {};
  vehicles.filter((v) => v.approvalStatus !== 'rejected').forEach((v) => { const k = String(v.registrationNumber || '').replace(/\s+/g, '').toUpperCase(); regCount[k] = (regCount[k] || 0) + 1; });
  const isDuplicate = (v) => v.approvalStatus !== 'rejected' && regCount[String(v.registrationNumber || '').replace(/\s+/g, '').toUpperCase()] > 1;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
      <div className="mb-6">
        <span className="eyebrow">MithilaVahan</span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">Admin panel</h1>
      </div>

      {/* Stats — clickable: jump to the relevant tab (and filter) */}
      {stats && (
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-6">
          {[
            ['Riders', stats.riders, null],
            ['Drivers', stats.drivers, () => { setTab('drivers'); setDriverFilter('all'); }],
            ['Pending drivers', stats.pendingDrivers, () => { setTab('drivers'); setDriverFilter('pending'); }],
            ['Vehicles', stats.vehicles, () => setTab('vehicles')],
            ['Pending vehicles', stats.pendingVehicles, () => setTab('vehicles')],
            ['Trips', stats.trips, null],
          ].map(([label, val, onClick]) => (
            <button
              key={label}
              type="button"
              onClick={onClick || undefined}
              className={`card p-3.5 text-left transition ${onClick ? 'card-hover cursor-pointer' : 'cursor-default'} ${label.startsWith('Pending') && val > 0 ? 'border-amber-300 bg-amber-50/60' : ''}`}
            >
              <div className="font-display text-3xl font-extrabold text-ink-900 leading-none">{val}</div>
              <div className="text-xs font-medium text-ink-900/55 mt-1">{label}</div>
            </button>
          ))}
        </div>
      )}

      <AdminNav
        tab={tab}
        onSelect={setTab}
        counts={{ help: helpCount, enquiries: stats?.newEnquiries, complaints: stats?.openComplaints }}
      />

      {tab === 'help' && <NeedsHelpTab onCount={setHelpCount} />}
      {tab === 'trips' && <TripsTab />}
      {tab === 'book' && <BookForCallerTab onChanged={() => { loadStats(); loadRiders(); }} />}
      {tab === 'tidy' && <TidyTab onChanged={() => { loadStats(); loadDrivers(); loadRiders(); loadVehicles(); loadEnquiries(); loadComplaints(); }} />}
      {tab === 'announcements' && <AnnouncementsTab />}
      {tab === 'funnel' && <FunnelTab />}
      {tab === 'person' && <FindPersonTab />}
      {tab === 'deleted' && <DeletedAccountsTab />}
      {tab === 'drivers' && (
        <div className="space-y-2">
          <FilterBar q={fq.drivers} onQ={setQ('drivers')} placeholder="Search drivers by name, phone or city"
            chips={chipsFor(drivers, DRIVER_DEFS)} chip={driverFilter} onChip={setDriverFilter} shown={visibleDrivers.length} total={drivers.length} />
          {visibleDrivers
            .map((d) => {
              const open = expandedDriver === d._id;
              return (
                <div key={d._id} className="card p-3">
                  {/* Summary row */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium">
                        {d.name} <span className="text-gray-500 text-sm">· {d.city || 'no city'}</span>
                      </div>
                      <a href={`tel:${d.phone}`} className="text-sm text-brand-600 hover:underline">{d.phone}</a>
                      {d.setup && (
                        d.setup.complete ? (
                          <div className="text-xs text-green-600 mt-0.5">✓ Setup complete</div>
                        ) : (
                          <div className="text-xs text-amber-600 mt-0.5">Needs: {d.setup.missing.join(', ')}</div>
                        )
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={d.driverStatus} />
                    </div>
                  </div>

                  {/* View details toggle */}
                  <button
                    onClick={() => setExpandedDriver(open ? null : d._id)}
                    className="text-brand-600 text-sm font-medium mt-2"
                  >
                    {open ? 'Hide details' : 'View details'}
                  </button>

                  {open && (
                    <div className="mt-3 border-t pt-3 space-y-3 text-sm">
                      {/* Contact & payment */}
                      <div className="grid grid-cols-2 gap-2">
                        <div><span className="text-gray-500">Phone:</span> <a href={`tel:${d.phone}`} className="text-brand-600">{d.phone}</a></div>
                        {d.whatsappNumber && (
                          <div><span className="text-gray-500">WhatsApp:</span>{' '}
                            <a href={`https://wa.me/91${String(d.whatsappNumber).replace(/\D/g,'').slice(-10)}`} target="_blank" rel="noreferrer" className="text-green-600">{d.whatsappNumber}</a>
                          </div>
                        )}
                        {d.upiNumber && <div><span className="text-gray-500">UPI no:</span> {d.upiNumber}</div>}
                        {d.upiId && <div><span className="text-gray-500">UPI ID:</span> {d.upiId}</div>}
                      </div>

                      {/* Documents */}
                      <div>
                        <div className="font-medium mb-1">Documents</div>
                        {(() => {
                          const docs = d.documents || {};
                          const items = [
                            ['Driving licence', docs.drivingLicense],
                            ['RC book', docs.rcBook],
                            ['Insurance', docs.insurance],
                          ];
                          return (
                            <div className="flex flex-wrap gap-3">
                              {items.map(([label, url]) => (
                                <div key={label} className="text-center">
                                  {url ? (
                                    <button type="button" onClick={() => setViewer({ url, title: `${d.name} — ${label}` })}>
                                      <img src={url} alt={label} className="w-24 h-24 object-cover rounded-md border hover:opacity-80 transition" />
                                    </button>
                                  ) : (
                                    <div className="w-24 h-24 rounded-md border-2 border-dashed flex items-center justify-center text-gray-300 text-xs text-center px-1">Not uploaded</div>
                                  )}
                                  <div className="text-xs text-gray-500 mt-1">{label}</div>
                                </div>
                              ))}
                            </div>
                          );
                        })()}
                      </div>

                      {/* Vehicles */}
                      <div>
                        <div className="font-medium mb-1">Vehicles ({d.vehicles?.length || 0})</div>
                        {(d.vehicles || []).length === 0 ? (
                          <div className="text-gray-500 text-xs">No vehicle added yet.</div>
                        ) : (
                          <div className="space-y-2">
                            {d.vehicles.map((v) => (
                              <div key={v._id} className="flex items-center gap-3 border rounded-md p-2">
                                {v.photos?.[0] && (
                                  <button type="button" onClick={() => setViewer({ url: v.photos[0], title: `${v.type} · ${v.model}` })}>
                                    <img src={v.photos[0]} alt="" className="w-14 h-14 object-cover rounded-md border hover:opacity-80 transition" />
                                  </button>
                                )}
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium capitalize">{v.type} · {v.model}</div>
                                  <div className="text-xs text-gray-500">{v.registrationNumber} · {v.city} · {v.capacity} seats</div>
                                  <div className="text-xs text-gray-500">
                                    {v.baseFare ? `Base ₹${v.baseFare} · ` : ''}{v.perKmRate ? `₹${v.perKmRate}/km · ` : ''}{v.perDayRate ? `₹${v.perDayRate}/day` : ''}
                                  </div>
                                </div>
                                <div className="flex flex-col items-end gap-1 shrink-0">
                                  <StatusBadge status={v.approvalStatus} />
                                  {v.approvalStatus !== 'approved' && (
                                    <button onClick={() => setVehicleStatus(v._id, 'approved', v)}
                                      className="bg-green-600 text-white text-xs px-2 py-1 rounded">Approve</button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Approve / reject / deactivate actions */}
                  <div className="flex flex-wrap items-center gap-2 mt-3">
                    {d.isSuspended && (
                      <span className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 px-2 py-1 rounded-full">
                        Deactivated
                      </span>
                    )}
                    {d.driverStatus !== 'approved' && (
                      <button onClick={() => setDriverStatus(d._id, 'approved')}
                        className="bg-green-600 text-white text-xs px-3 py-1.5 rounded-lg">Approve driver</button>
                    )}
                    {d.driverStatus !== 'rejected' && (
                      <button onClick={() => setDriverStatus(d._id, 'rejected')}
                        className="border border-red-200 text-red-600 text-xs px-3 py-1.5 rounded-lg">Reject</button>
                    )}
                    <button
                      onClick={() => setVehTarget(d)}
                      className="border border-gray-300 text-gray-700 text-xs px-3 py-1.5 rounded-lg hover:bg-gray-50"
                    >
                      + Add vehicle
                    </button>
                    <button
                      onClick={() => setDelTarget({ kind: 'user', id: d._id, label: d.name || d.phone })}
                      className="border border-red-200 text-red-600 text-xs px-3 py-1.5 rounded-lg hover:bg-red-50"
                    >
                      Delete account
                    </button>
                    <button
                      onClick={() => setPwTarget(d)}
                      className="border border-gray-300 text-gray-700 text-xs px-3 py-1.5 rounded-lg hover:bg-gray-50"
                    >
                      🔑 Reset password
                    </button>
                    {/* Deactivate blocks the driver from logging in / receiving trips
                        without deleting them (keeps trip history). */}
                    <button
                      onClick={() => setSuspendTarget(d)}
                      className={`text-xs px-3 py-1.5 rounded-lg ${
                        d.isSuspended
                          ? 'bg-brand-600 text-white hover:bg-brand-700'
                          : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {d.isSuspended ? 'Reactivate' : 'Deactivate'}
                    </button>
                  </div>
                </div>
              );
            })}
          {drivers.length === 0 && <p className="text-gray-500 text-sm">No drivers yet.</p>}
          {drivers.length > 0 && visibleDrivers.length === 0 && <p className="text-gray-500 text-sm">No drivers match this filter.</p>}
        </div>
      )}

      {tab === 'riders' && (
        <div className="space-y-2">
          <FilterBar q={fq.riders} onQ={setQ('riders')} placeholder="Search riders by name, phone or city"
            chips={chipsFor(riders, RIDER_DEFS)} chip={fc.riders} onChip={setChip('riders')} shown={visibleRiders.length} total={riders.length} />
          {visibleRiders.map((r) => (
            <div key={r._id} className="card p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-medium truncate">
                  {r.name || 'Rider'}
                  {r.isSuspended && (
                    <span className="ml-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-full align-middle">
                      Deactivated
                    </span>
                  )}
                </div>
                <div className="text-sm text-gray-500 truncate">
                  <a href={`tel:${r.phone}`} className="text-brand-600 hover:underline">{r.phone}</a>
                  {r.city ? ` · ${r.city}` : ''}
                  {r.ratingCount > 0 ? ` · ★ ${r.ratingAvg?.toFixed(1)} (${r.ratingCount})` : ''}
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-1.5 shrink-0">
              <button
                onClick={() => setPwTarget(r)}
                className="text-xs px-3 py-1.5 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                🔑 Reset password
              </button>
              <button
                onClick={() => setSuspendTarget(r)}
                className={`text-xs px-3 py-1.5 rounded-lg shrink-0 ${
                  r.isSuspended
                    ? 'bg-brand-600 text-white hover:bg-brand-700'
                    : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                }`}
              >
                {r.isSuspended ? 'Reactivate' : 'Deactivate'}
              </button>
              <button
                onClick={() => setDelTarget({ kind: 'user', id: r._id, label: r.name || r.phone })}
                className="text-xs px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
              >
                Delete
              </button>
              </div>
            </div>
          ))}
          {riders.length === 0 && <p className="text-gray-500 text-sm">No riders yet.</p>}
          {riders.length > 0 && visibleRiders.length === 0 && <p className="text-gray-500 text-sm">No riders match this filter.</p>}
        </div>
      )}

      {tab === 'vehicles' && (
        <div className="space-y-2">
          <FilterBar q={fq.vehicles} onQ={setQ('vehicles')} placeholder="Search vehicles by model, registration, owner or city"
            chips={chipsFor(vehicles, VEHICLE_DEFS)} chip={fc.vehicles} onChip={setChip('vehicles')} shown={visibleVehicles.length} total={vehicles.length} />
          {visibleVehicles.map((v) => (
            <div key={v._id} className="card p-3 flex items-center justify-between">
              <div>
                <div className="font-medium capitalize">{v.type} · {v.model}
                  {isDuplicate(v) && <span className="ml-2 text-xs font-semibold normal-case text-amber-800 bg-amber-100 border border-amber-200 rounded-full px-2 py-0.5">Duplicate registration</span>}
                </div>
                <div className="text-sm text-gray-500">
                  {v.registrationNumber} · {v.city} · owner: {v.owner?.name}
                </div>
                <div className="text-xs text-gray-500">
                  {v.category ? `${v.category} · ` : ''}{v.perKmRate ? `₹${v.perKmRate}/km` : 'no rate set'}{v.isActive === false ? ' · hidden' : ''}{v.photos?.length ? ` · ${v.photos.length} photo${v.photos.length > 1 ? 's' : ''}` : ' · no photo'}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={v.approvalStatus} />
                <button onClick={() => setEditingVehicle(v)} className="border text-xs px-2 py-1 rounded">Edit</button>
                {v.approvalStatus !== 'approved' && (
                  <button onClick={() => setVehicleStatus(v._id, 'approved', v)}
                    className="bg-green-600 text-white text-xs px-2 py-1 rounded">Approve</button>
                )}
                {v.approvalStatus !== 'rejected' && (
                  <button onClick={() => setVehicleStatus(v._id, 'rejected')}
                    className="border text-red-600 text-xs px-2 py-1 rounded">Reject</button>
                )}
              </div>
            </div>
          ))}
          <EditVehicleModal vehicle={editingVehicle} onClose={() => setEditingVehicle(null)} onDone={() => { setEditingVehicle(null); loadVehicles(); }} />
          {vehicles.length === 0 && <p className="text-gray-500 text-sm">No vehicles yet.</p>}
          {vehicles.length > 0 && visibleVehicles.length === 0 && <p className="text-gray-500 text-sm">No vehicles match this filter.</p>}
        </div>
      )}

      {tab === 'complaints' && (
        <div className="space-y-2">
          <FilterBar q={fq.complaints} onQ={setQ('complaints')} placeholder="Search complaints"
            chips={chipsFor(complaints, COMPLAINT_DEFS)} chip={fc.complaints} onChip={setChip('complaints')} shown={visibleComplaints.length} total={complaints.length} />
          {complaints.length === 0 && <p className="text-gray-500 text-sm">No complaints yet.</p>}
          {complaints.length > 0 && visibleComplaints.length === 0 && <p className="text-gray-500 text-sm">No complaints match this filter.</p>}
          {visibleComplaints.map((c) => (
            <div key={c._id} className="card p-3">
              <div className="flex items-center justify-between">
                <div className="font-medium">{c.subject}</div>
                <span className={`text-xs px-2 py-0.5 rounded-full ${
                  c.status === 'resolved' ? 'bg-green-100 text-green-700'
                    : c.status === 'in-progress' ? 'bg-blue-100 text-blue-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>{c.status}</span>
              </div>
              <div className="text-sm text-gray-500">
                {c.user?.name} ({c.role}) ·{' '}
                {c.user?.phone && <a href={`tel:${c.user.phone}`} className="text-brand-600">{c.user.phone}</a>}
              </div>
              <p className="text-sm text-gray-700 mt-1">{c.message}</p>
              {c.adminResponse && (
                <div className="mt-2 bg-brand-50 border border-brand-100 rounded-md p-2 text-sm">
                  <span className="font-medium text-brand-700">Your response: </span>{c.adminResponse}
                </div>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                <button onClick={() => setRespondTo(c)}
                  className="bg-brand-600 text-white text-xs px-3 py-1 rounded">Respond & resolve</button>
                {c.status !== 'in-progress' && (
                  <button onClick={() => setComplaintStatus(c._id, 'in-progress')}
                    className="border text-xs px-3 py-1 rounded">Mark in-progress</button>
                )}
                {c.status !== 'resolved' && (
                  <button onClick={() => setComplaintStatus(c._id, 'resolved')}
                    className="border text-xs px-3 py-1 rounded">Mark resolved</button>
                )}
                <button onClick={() => setDelTarget({ kind: 'complaint', id: c._id, label: `the complaint "${c.subject}"` })}
                  className="border border-red-200 text-red-600 text-xs px-3 py-1 rounded hover:bg-red-50">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'enquiries' && (
        <div className="space-y-2">
          <FilterBar q={fq.enquiries} onQ={setQ('enquiries')} placeholder="Search enquiries by name, phone, type or details"
            chips={chipsFor(enquiries, ENQUIRY_DEFS)} chip={fc.enquiries} onChip={setChip('enquiries')} shown={visibleEnquiries.length} total={enquiries.length} />
          {enquiries.length === 0 && <p className="text-gray-500 text-sm">No enquiries yet.</p>}
          {enquiries.length > 0 && visibleEnquiries.length === 0 && <p className="text-gray-500 text-sm">No enquiries match this filter.</p>}
          {visibleEnquiries.map((en) => (
            <div key={en._id} className="card p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="font-medium capitalize">
                  {en.type} enquiry
                  {en.city ? <span className="text-gray-500 font-normal"> · {en.city}</span> : null}
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${
                  en.status === 'closed' ? 'bg-gray-200 text-gray-600'
                    : en.status === 'contacted' ? 'bg-blue-100 text-blue-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>{en.status}</span>
              </div>
              <div className="text-sm text-gray-500">
                {en.name} ·{' '}
                <a href={`tel:${en.phone}`} className="text-brand-600">{en.phone}</a>
                {en.date ? <span className="text-gray-500"> · {en.date}</span> : null}
              </div>
              <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{en.details}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/91${String(en.phone).replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(`Hi ${en.name}, this is MithilaVahan regarding your ${en.type} enquiry.`)}`}
                  target="_blank" rel="noreferrer"
                  className="bg-green-600 text-white text-xs px-3 py-1 rounded"
                >
                  WhatsApp
                </a>
                {en.status !== 'contacted' && (
                  <button onClick={() => setEnquiryStatus(en._id, 'contacted')}
                    className="border text-xs px-3 py-1 rounded">Mark contacted</button>
                )}
                {en.status !== 'closed' && (
                  <button onClick={() => setEnquiryStatus(en._id, 'closed')}
                    className="border text-xs px-3 py-1 rounded">Close</button>
                )}
                <button onClick={() => setDelTarget({ kind: 'enquiry', id: en._id, label: `${en.name}'s enquiry` })}
                  className="border border-red-200 text-red-600 text-xs px-3 py-1 rounded hover:bg-red-50">Delete</button>
              </div>
              <div className="text-xs text-gray-500 mt-2">
                {new Date(en.createdAt).toLocaleString('en-IN')}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'settings' && (
        <div className="space-y-6">
          <BackupsCard />
          {/* Commission */}
          <div className="card p-4 max-w-md space-y-3">
            <h3 className="font-medium">Platform commission</h3>
            <p className="text-sm text-gray-500">
              Percentage the platform charges per completed trip. Keep it at <b>0</b> to stay
              fully free (riders pay drivers directly by UPI/cash). Raising it starts recording a
              platform fee on new trips — historical trips keep the rate that applied when they
              completed.
            </p>
            <div className="flex items-center gap-2">
              <input
                type="number" min={0} max={100}
                value={commission}
                onChange={(e) => setCommission(e.target.value)}
                className="w-24 border rounded-md px-3 py-2"
              />
              <span className="text-gray-600">%</span>
              <button onClick={saveCommission} disabled={savingCommission} className="btn-primary text-sm">
                {savingCommission ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>

          {/* Indicative fare guide */}
          <div className="card p-4">
            <h3 className="font-medium">Indicative fare guide</h3>
            <p className="text-sm text-gray-500 mb-3">
              Shown to riders on the home page and used for instant fare estimates. Each owner
              still sets their own rate; these are guidance figures.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-gray-500">
                  <tr>
                    <th className="text-left py-1 pr-2">Label</th>
                    <th className="text-left py-1 pr-2">Type</th>
                    <th className="text-left py-1 pr-2">Base ₹</th>
                    <th className="text-left py-1 pr-2">Per km ₹</th>
                    <th className="text-left py-1 pr-2">Per day ₹</th>
                  </tr>
                </thead>
                <tbody>
                  {fareGuide.map((r, i) => (
                    <tr key={i}>
                      <td className="py-1 pr-2">
                        <input value={r.label} onChange={(e) => updateFareRow(i, 'label', e.target.value)}
                          className="border rounded px-2 py-1 w-28" />
                      </td>
                      <td className="py-1 pr-2">
                        <select aria-label="Vehicle type" value={r.vehicleType} onChange={(e) => updateFareRow(i, 'vehicleType', e.target.value)}
                          className="border rounded px-2 py-1">
                          {['car', 'auto', 'tempo', 'bus', 'truck', 'bike'].map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </td>
                      <td className="py-1 pr-2">
                        <input type="number" value={r.baseFare} onChange={(e) => updateFareRow(i, 'baseFare', e.target.value)}
                          className="border rounded px-2 py-1 w-20" />
                      </td>
                      <td className="py-1 pr-2">
                        <input type="number" value={r.perKm} onChange={(e) => updateFareRow(i, 'perKm', e.target.value)}
                          className="border rounded px-2 py-1 w-20" />
                      </td>
                      <td className="py-1 pr-2">
                        <input type="number" value={r.perDay} onChange={(e) => updateFareRow(i, 'perDay', e.target.value)}
                          className="border rounded px-2 py-1 w-24" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button onClick={saveFares} disabled={savingFares} className="btn-primary text-sm mt-3">
              {savingFares ? 'Saving…' : 'Save fares'}
            </button>
          </div>
        </div>
      )}

      {/* In-app document/photo viewer (avoids new-tab issues in the PWA) */}
      <ImageViewer item={viewer} onClose={() => setViewer(null)} />

      {/* Respond to a complaint */}
      <PromptModal
        open={!!respondTo}
        title="Respond to complaint"
        description={respondTo ? `Replying to: ${respondTo.subject}` : ''}
        fields={[{ name: 'response', label: 'Your response', type: 'textarea', required: true, placeholder: 'Type your reply to the user…' }]}
        submitText="Send & resolve"
        onCancel={() => setRespondTo(null)}
        onSubmit={doRespond}
      />

      {/* Reset a user's password (for people with no email on file) */}
      <ConfirmModal
        open={!!pwTarget}
        title="Reset password?"
        message={`This sets a new random password for ${pwTarget?.name || 'this user'} (${pwTarget?.phone || ''}). Their old password stops working. You'll see the new one once, to pass on to them.`}
        confirmText="Reset password"
        variant="danger"
        onCancel={() => setPwTarget(null)}
        onConfirm={doResetPassword}
      />
      <ConfirmModal
        open={!!pwResult}
        title="New password"
        message={pwResult ? `${pwResult.name} (${pwResult.phone}) — new password: ${pwResult.password}   Copy it now; it won't be shown again.` : ''}
        confirmText="Send on WhatsApp"
        cancelText="Done"
        onCancel={() => setPwResult(null)}
        onConfirm={() => {
          const digits = String(pwResult.phone || '').replace(/\D/g, '').slice(-10);
          const text = `Hi ${pwResult.name}, your MithilaVahan password has been reset. New password: ${pwResult.password}  Please log in at https://www.mithilavahan.in/login`;
          window.open(`https://wa.me/91${digits}?text=${encodeURIComponent(text)}`, '_blank');
          setPwResult(null);
        }}
      />

      {/* Deactivate / reactivate a user (driver or rider) */}
      <ConfirmModal
        open={!!suspendTarget}
        title={suspendTarget?.isSuspended ? 'Reactivate account?' : 'Deactivate account?'}
        message={
          suspendTarget?.isSuspended
            ? `${suspendTarget?.name || 'This user'} will be able to sign in and use the app again.`
            : `${suspendTarget?.name || 'This user'} will be logged out and blocked from signing in`
              + (suspendTarget?.role === 'driver' ? ', taken offline, and will stop receiving trips' : '')
              + `. Their history is kept and you can reactivate anytime.`
        }
        confirmText={suspendTarget?.isSuspended ? 'Reactivate' : 'Deactivate'}
        variant={suspendTarget?.isSuspended ? 'primary' : 'danger'}
        onCancel={() => setSuspendTarget(null)}
        onConfirm={doSuspension}
      />
      <ConfirmModal
        open={!!delTarget}
        title={delTarget?.kind === 'user' ? `Delete ${delTarget.label}'s account?` : `Delete ${delTarget?.label || 'this'}?`}
        message={delTarget?.kind === 'user'
          ? 'They are signed out and hidden now. Their details are removed after 90 days, and you can restore them from "Deleted accounts" until then. Trip history stays.'
          : 'This removes it for good and cannot be undone.'}
        confirmText="Yes, delete"
        variant="danger"
        onConfirm={doDelete}
        onCancel={() => setDelTarget(null)}
      />
      <AddVehicleModal driver={vehTarget} onClose={() => setVehTarget(null)} onDone={() => { setVehTarget(null); loadVehicles(); loadStats(); }} />
    </div>
  );
}
