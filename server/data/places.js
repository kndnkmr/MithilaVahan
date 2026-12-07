// Well-known local places, suggested first as someone types (OpenStreetMap is thin for these towns).
// lat/lng come from OpenStreetMap where the place is mapped; places without them are still suggested by name.
// To add a place: one line here. `alias` is other spellings people type.
const P = (name, city, kind, lat, lng, alias = '') => ({ name, city, kind, lat, lng, alias });
module.exports = [
  // Darbhanga
  P('Darbhanga Junction (railway station)', 'Darbhanga', 'station', 26.15453, 85.9077, 'darbhanga station railway jn'),
  P('Laheriasarai railway station', 'Darbhanga', 'station', 26.1121, 85.90482, 'lheriasarai lehriasarai station'),
  P('Darbhanga Airport (DBR)', 'Darbhanga', 'airport', 26.19461, 85.91624, 'dbr airport hawai adda'),
  P('DMCH (Darbhanga Medical College & Hospital)', 'Darbhanga', 'hospital', 26.13465, 85.90435, 'dmch medical college hospital'),
  P('Laheriasarai', 'Darbhanga', 'area', 26.1188, 85.89757, 'lheriasarai lehriasarai'),
  P('Tower Chowk', 'Darbhanga', 'chowk', null, null, 'tower'),
  P('Lalbagh', 'Darbhanga', 'area', null, null, 'lal bagh'),
  P('Hasan Chowk', 'Darbhanga', 'chowk', null, null, ''),
  P('Donar Chowk', 'Darbhanga', 'chowk', 26.14454, 85.90925, 'donar gumti'),
  P('Allalpatti', 'Darbhanga', 'area', 26.13588, 85.91041, 'alalpatti allalpatti gumti'),
  P('Bela More', 'Darbhanga', 'chowk', 26.16939, 85.90288, 'bela mor'),
  P('Benta', 'Darbhanga', 'area', null, null, ''),
  P('Kadirabad', 'Darbhanga', 'area', null, null, ''),
  P('Mirzapur', 'Darbhanga', 'area', null, null, ''),
  P('Shubhankarpur', 'Darbhanga', 'area', null, null, 'subhankarpur'),
  P('Shyama Mai Mandir', 'Darbhanga', 'temple', 26.1605, 85.89992, 'shyama mai temple'),
  P('LNMU (Lalit Narayan Mithila University)', 'Darbhanga', 'university', 26.16273, 85.89858, 'lnmu mithila university'),
  P('Kameshwar Singh Sanskrit University', 'Darbhanga', 'university', 26.16736, 85.89615, 'ksdsu sanskrit university'),
  P('Chandradhari Museum', 'Darbhanga', 'museum', 26.15216, 85.90679, 'museum'),
  P('Raj Kila (Darbhanga Fort)', 'Darbhanga', 'landmark', null, null, 'raj quila fort'),
  P('Darbhanga Bus Stand', 'Darbhanga', 'bus', null, null, 'bus stand'),
  // Muzaffarpur
  P('Muzaffarpur Junction (railway station)', 'Muzaffarpur', 'station', 26.1224, 85.37839, 'muzaffarpur station railway jn'),
  P('Muzaffarpur Airport', 'Muzaffarpur', 'airport', 26.11806, 85.31321, 'patahi airport'),
  P('SKMCH (Sri Krishna Medical College & Hospital)', 'Muzaffarpur', 'hospital', 26.16777, 85.39139, 'skmch medical college hospital'),
  P('Sadar Hospital Muzaffarpur', 'Muzaffarpur', 'hospital', 26.12211, 85.38239, 'sadar hospital'),
  P('Juran Chhapra', 'Muzaffarpur', 'area', 26.1224, 85.38, 'juran chapra'),
  P('BRA Bihar University', 'Muzaffarpur', 'university', 26.10997, 85.37703, 'bihar university brabu'),
  P('Motijheel', 'Muzaffarpur', 'area', null, null, 'moti jheel'),
  P('Zero Mile', 'Muzaffarpur', 'chowk', null, null, 'zero mile'),
  P('Mithanpura', 'Muzaffarpur', 'area', null, null, ''),
  P('Brahmpura', 'Muzaffarpur', 'area', null, null, 'brahampura'),
  P('Bhagwanpur Chowk', 'Muzaffarpur', 'chowk', null, null, 'bhagwanpur'),
  P('Kalyani Chowk', 'Muzaffarpur', 'chowk', null, null, 'kalyani'),
  P('Saraiyaganj Tower', 'Muzaffarpur', 'chowk', null, null, 'saraiyaganj'),
  P('Bairiya Bus Stand', 'Muzaffarpur', 'bus', null, null, 'bairia bus stand'),
  // Further afield (common pickups / drops)
  P('Patna Airport (Jay Prakash Narayan)', 'Patna', 'airport', 25.59185, 85.09005, 'patna airport jpn'),
  P('Patna Junction (railway station)', 'Patna', 'station', 25.60321, 85.13769, 'patna station jn'),
  P('Madhubani railway station', 'Madhubani', 'station', 26.34888, 86.07702, 'madhubani station'),
  P('Samastipur Junction', 'Samastipur', 'station', 25.85928, 85.78664, 'samastipur station jn'),
  P('Janakpur Dham railway station', 'Janakpur', 'station', 26.73398, 85.93686, 'janakpur station'),
];
