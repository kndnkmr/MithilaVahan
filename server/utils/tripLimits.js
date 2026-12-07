// Stops one account from flooding drivers and the admin with booking requests.
// Generous for real people: a family can have a few trips planned and book several in a day.
const MAX_OPEN = 3; // requests still waiting for a driver
const MAX_PER_DAY = 10; // requests made in the last 24 hours (all kinds)

// Returns an error message (English / Hindi) or null if the request is fine.
function checkTripLimits({ waiting = 0, last24h = 0 } = {}) {
  if (waiting >= MAX_OPEN) {
    return `You already have ${MAX_OPEN} requests waiting for a driver. Please wait for one to be accepted or cancel one first. / आपके ${MAX_OPEN} रिक्वेस्ट पहले से ड्राइवर का इंतज़ार कर रहे हैं। पहले किसी एक को रद्द करें या स्वीकार होने दें।`;
  }
  if (last24h >= MAX_PER_DAY) {
    return 'You have made many requests today. Please call us to book more. / आज आपने बहुत रिक्वेस्ट की हैं। और बुकिंग के लिए हमें कॉल करें।';
  }
  return null;
}

module.exports = { MAX_OPEN, MAX_PER_DAY, checkTripLimits };
