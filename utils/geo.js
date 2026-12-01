// 地球平均半径（km），来源：IUGG 平均地球半径 6371.0088 km
var EARTH_RADIUS_KM = 6371.0088;

function toRad(deg) {
  return deg * Math.PI / 180;
}

// 大圆（球面）直线距离，单位 km
function haversine(a, b) {
  var lat1 = toRad(a.latitude);
  var lat2 = toRad(b.latitude);
  var dLat = lat2 - lat1;
  var dLng = toRad(b.longitude - a.longitude);
  var sinLat = Math.sin(dLat / 2);
  var sinLng = Math.sin(dLng / 2);
  var h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

// 以 center 为圆心生成半径 radiusKm 的闭合折线点列
// 1 纬度约 111.32 km；经度方向按 cos(lat) 缩放
function circlePoints(center, radiusKm, segments) {
  var n = segments || 120;
  var lat = center.latitude;
  var lng = center.longitude;
  var latDelta = radiusKm / 111.32;
  var cosLat = Math.abs(Math.cos(toRad(lat)));
  var lonDelta = radiusKm / (111.32 * Math.max(cosLat, 0.01));
  var points = [];
  for (var i = 0; i <= n; i++) {
    var theta = 2 * Math.PI * i / n;
    points.push({
      latitude: lat + latDelta * Math.sin(theta),
      longitude: lng + lonDelta * Math.cos(theta)
    });
  }
  return points;
}

// 根据最远目标与圈数给出建议缩放级别（经验公式，非精确比例）
function suggestScale(center, destinations, ringCount) {
  var maxKm = ringCount * 50;
  for (var i = 0; i < destinations.length; i++) {
    maxKm = Math.max(maxKm, haversine(center, destinations[i]));
  }
  var scale = Math.round(13 - Math.log(Math.max(maxKm, 50) / 50) / Math.LN2 * 1.2);
  return Math.max(5, Math.min(14, scale));
}

module.exports = {
  haversine: haversine,
  circlePoints: circlePoints,
  suggestScale: suggestScale
};
