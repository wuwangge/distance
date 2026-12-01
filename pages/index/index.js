var geo = require('../../utils/geo.js');

var RING_COLORS = [
  '#E24B4A', '#BA7517', '#1D9E75', '#378ADD', '#7F77DD',
  '#D4537E', '#5F5E5A', '#639922', '#993C1D', '#0F6E56'
];

var DEFAULT_CENTER = {
  name: '北京天安门',
  latitude: 39.908722,
  longitude: 116.397499
};

// 示例目的地：城市中心近似坐标，可直接在代码里替换成你自己的目的地
var DEFAULT_DESTINATIONS = [
  { id: 1, name: '天津', latitude: 39.3434, longitude: 117.3616 },
  { id: 2, name: '保定', latitude: 38.8740, longitude: 115.4648 },
  { id: 3, name: '张家口', latitude: 40.7686, longitude: 114.8865 },
  { id: 4, name: '济南', latitude: 36.6512, longitude: 117.1201 }
];

function fmt(km) {
  return km.toFixed(1);
}

Page({
  data: {
    center: DEFAULT_CENTER,
    viewCenter: {
      latitude: DEFAULT_CENTER.latitude,
      longitude: DEFAULT_CENTER.longitude
    },
    centerName: DEFAULT_CENTER.name,
    centerLat: '39.908722',
    centerLng: '116.397499',
    ringCount: 4,
    scale: 9,
    destinations: [],
    polylines: [],
    markers: [],
    picking: '',
    hint: '',
    newName: '',
    newLat: '',
    newLng: '',
    nextId: 100
  },

  onLoad: function () {
    var list = DEFAULT_DESTINATIONS.map(function (d) {
      return { id: d.id, name: d.name, latitude: d.latitude, longitude: d.longitude };
    });
    this.setData({ destinations: list }, () => this.recalc());
  },

  // 重新计算距离、同心圆折线、地图标记和视野缩放
  recalc: function () {
    var center = this.data.center;
    var destinations = this.data.destinations.map((d) => {
      var distance = geo.haversine(center, d);
      return {
        id: d.id,
        name: d.name,
        latitude: d.latitude,
        longitude: d.longitude,
        distanceText: fmt(distance)
      };
    });

    var polylines = [];
    for (var i = 1; i <= this.data.ringCount; i++) {
      polylines.push({
        points: geo.circlePoints(center, i * 50, 120),
        color: RING_COLORS[(i - 1) % RING_COLORS.length],
        width: 2,
        dottedLine: i % 2 === 0
      });
    }

    var markers = [{
      id: 0,
      latitude: center.latitude,
      longitude: center.longitude,
      iconPath: '/assets/center.png',
      width: 28,
      height: 28,
      zIndex: 10,
      callout: {
        content: this.data.centerName + '（中心）',
        color: '#0C447C',
        fontSize: 12,
        anchorX: 0,
        anchorY: -42,
        display: 'ALWAYS',
        bgColor: '#FFFFFF',
        borderColor: '#185FA5',
        borderWidth: 1,
        borderRadius: 6,
        padding: 6
      }
    }];

    destinations.forEach((d) => {
      markers.push({
        id: d.id,
        latitude: d.latitude,
        longitude: d.longitude,
        iconPath: '/assets/target.png',
        width: 24,
        height: 24,
        callout: {
          content: d.name + ' · ' + d.distanceText + ' km',
          color: '#501313',
          fontSize: 12,
          anchorX: 0,
          anchorY: -38,
          display: 'ALWAYS',
          bgColor: '#FFFFFF',
          borderColor: '#E24B4A',
          borderWidth: 1,
          borderRadius: 6,
          padding: 6
        }
      });
    });

    this.setData({
      destinations: destinations,
      polylines: polylines,
      markers: markers,
      scale: geo.suggestScale(center, destinations, this.data.ringCount)
    });
  },

  applyCenter: function () {
    var lat = Number(this.data.centerLat);
    var lng = Number(this.data.centerLng);
    if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      wx.showToast({ icon: 'none', title: '经纬度无效' });
      return;
    }
    var name = this.data.centerName || '自定义中心';
    this.setData({
      center: { name: name, latitude: lat, longitude: lng },
      viewCenter: { latitude: lat, longitude: lng },
      hint: '中心点已更新为 ' + name
    }, () => this.recalc());
  },

  locate: function () {
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        this.setData({
          center: { name: '我的位置', latitude: res.latitude, longitude: res.longitude },
          viewCenter: { latitude: res.latitude, longitude: res.longitude },
          centerName: '我的位置',
          centerLat: String(res.latitude),
          centerLng: String(res.longitude),
          hint: '已用当前位置作为中心'
        }, () => this.recalc());
      },
      fail: () => {
        wx.showToast({ icon: 'none', title: '定位失败，请手动选点' });
      }
    });
  },

  pickCenter: function () {
    this.setData({ picking: 'center', hint: '请点击地图任意位置，设为新的中心点' });
  },

  pickDestination: function () {
    this.setData({ picking: 'destination', hint: '请点击地图，坐标会自动填入目的地输入框' });
  },

  onMapTap: function (e) {
    if (!this.data.picking) return;
    var lat = e.detail.latitude;
    var lng = e.detail.longitude;
    if (this.data.picking === 'center') {
      this.setData({
        center: { name: '自定义中心', latitude: lat, longitude: lng },
        viewCenter: { latitude: lat, longitude: lng },
        centerName: '自定义中心',
        centerLat: String(lat),
        centerLng: String(lng),
        picking: '',
        hint: '中心点已更新'
      }, () => this.recalc());
    } else {
      this.setData({
        newLat: String(lat),
        newLng: String(lng),
        picking: '',
        hint: '坐标已填入，请输入名称后点添加'
      });
    }
  },

  onMarkerTap: function (e) {
    if (e.detail.markerId === 0) return;
    var id = e.detail.markerId;
    for (var i = 0; i < this.data.destinations.length; i++) {
      if (this.data.destinations[i].id === id) {
        var d = this.data.destinations[i];
        wx.showModal({
          title: d.name,
          content: '距中心直线距离：' + d.distanceText + ' km',
          showCancel: false
        });
        return;
      }
    }
  },

  onRingChange: function (e) {
    this.setData({ ringCount: Number(e.detail.value) }, () => this.recalc());
  },

  onCenterNameInput: function (e) {
    this.setData({ centerName: e.detail.value });
  },

  onCenterLatInput: function (e) {
    this.setData({ centerLat: e.detail.value });
  },

  onCenterLngInput: function (e) {
    this.setData({ centerLng: e.detail.value });
  },

  onNewNameInput: function (e) {
    this.setData({ newName: e.detail.value });
  },

  onNewLatInput: function (e) {
    this.setData({ newLat: e.detail.value });
  },

  onNewLngInput: function (e) {
    this.setData({ newLng: e.detail.value });
  },

  addDestination: function () {
    var name = this.data.newName.trim();
    var lat = Number(this.data.newLat);
    var lng = Number(this.data.newLng);
    if (!name) {
      wx.showToast({ icon: 'none', title: '请输入目的地名称' });
      return;
    }
    if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      wx.showToast({ icon: 'none', title: '请输入有效经纬度' });
      return;
    }
    var list = this.data.destinations.slice();
    list.push({ id: this.data.nextId, name: name, latitude: lat, longitude: lng });
    this.setData({
      destinations: list,
      nextId: this.data.nextId + 1,
      newName: '',
      newLat: '',
      newLng: '',
      hint: '已添加目的地：' + name
    }, () => this.recalc());
  },

  removeDestination: function (e) {
    var id = Number(e.currentTarget.dataset.id);
    var list = this.data.destinations.filter((d) => d.id !== id);
    this.setData({ destinations: list }, () => this.recalc());
  },

  focusDestination: function (e) {
    var id = Number(e.currentTarget.dataset.id);
    for (var i = 0; i < this.data.destinations.length; i++) {
      var d = this.data.destinations[i];
      if (d.id === id) {
        this.setData({
          viewCenter: { latitude: d.latitude, longitude: d.longitude },
          scale: 12
        });
        return;
      }
    }
  },

  backToCenter: function () {
    this.setData({
      viewCenter: {
        latitude: this.data.center.latitude,
        longitude: this.data.center.longitude
      },
      scale: geo.suggestScale(this.data.center, this.data.destinations, this.data.ringCount)
    });
  }
});
