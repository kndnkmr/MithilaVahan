const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const {
  stats, listDrivers, listRiders, setDriverStatus, listVehicles, setVehicleStatus,
  deleteTrips, deleteEnquiry, deleteComplaint, deleteUser, tidyPreview, tidyApply, testDataList, testDataClean, bookForCaller, addVehicleForDriver, searchTrips, listDeletedUsers, restoreUser, needsHelp, ackNeedsHelp, getBackups, runBackupNow, backupDownload, addCity, updateCity, setSuspension, resetUserPassword, getSettings, updateSettings,
} = require('../controllers/adminController');

const router = express.Router();

// Everything here requires an admin.
router.use(protect, authorize('admin'));

router.get('/stats', stats);

router.get('/drivers', listDrivers);
router.put('/drivers/:id/status', setDriverStatus);

router.get('/riders', listRiders);
router.get('/needs-help', needsHelp);
router.get('/trips', searchTrips);
router.post('/trips/delete', deleteTrips);
router.delete('/enquiries/:id', deleteEnquiry);
router.delete('/complaints/:id', deleteComplaint);
router.delete('/users/:id', deleteUser);
router.get('/tidy', tidyPreview);
router.post('/tidy', tidyApply);
router.get('/test-data', testDataList);
router.post('/test-data/clean', testDataClean);
router.post('/bookings', bookForCaller);
router.post('/drivers/:id/vehicles', addVehicleForDriver);
router.get('/trips/:id/candidates', require('../controllers/tripController').adminCandidates);
router.put('/trips/:id/assign', require('../controllers/tripController').adminAssign);
router.get('/deleted-users', listDeletedUsers);
router.put('/users/:id/restore', restoreUser);
router.get('/backups', getBackups);
router.post('/backups/run', runBackupNow);
router.get('/backups/download', backupDownload);
router.put('/trips/:id/help-ack', ackNeedsHelp);

const extras = require('../controllers/adminExtrasController');
router.get('/vehicles', listVehicles);
router.put('/vehicles/:id', extras.editVehicle);
router.get('/users/search', extras.searchUsers);
router.get('/users/:id', extras.userOverview);
router.put('/users/:id/profile', extras.editProfile);
router.get('/funnel', extras.getFunnel);
router.put('/vehicles/:id/status', setVehicleStatus);

router.post('/cities', addCity);
router.put('/cities/:id', updateCity);

router.put('/users/:id/suspension', setSuspension);
router.put('/users/:id/password', resetUserPassword);

router.get('/settings', getSettings);
router.put('/settings', updateSettings);

const { listComplaints, updateComplaint } = require('../controllers/complaintController');
router.get('/complaints', listComplaints);
router.put('/complaints/:id', updateComplaint);

const { listEnquiries, updateEnquiry } = require('../controllers/enquiryController');
router.get('/enquiries', listEnquiries);
router.put('/enquiries/:id', updateEnquiry);

const ann = require('../controllers/announcementController');
router.get('/announcements', ann.listAll);
router.post('/announcements', ann.create);
router.put('/announcements/:id', ann.update);
router.delete('/announcements/:id', ann.remove);
module.exports = router;
