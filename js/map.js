const ICON_BASE_URL = 'https://bootselector.github.io/icon/';
const POINT_ICONS = {
  SE: `${ICON_BASE_URL}se.png`,
  S: `${ICON_BASE_URL}s.png`,
  E: `${ICON_BASE_URL}e.png`,
  B: `${ICON_BASE_URL}b.png`,
};
const MOUNTAIN_ICON = `${ICON_BASE_URL}banner.png`;

function getQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const path = params.get('path') || '';
  const posRaw = params.get('pos') || '';
  let center = { lat: 35.360636, lng: 138.727369 };

  if (posRaw) {
    const parts = posRaw.split(',').map(Number);
    // pos は 経度,緯度 の順（例: 138.940693,35.582805）
    if (parts.length >= 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
      center = { lng: parts[0], lat: parts[1] };
    }
  }
  return { path, center };
}

function applyLayerStyle(map) {
  map.data.setStyle((feature) => {
    const geomType = feature.getGeometry().getType();
    const name = feature.getProperty('name') || '';
    const desc = feature.getProperty('description') || '';

    if (geomType === 'Point') {
      const iconUrl = POINT_ICONS[name] || MOUNTAIN_ICON;
      return {
        icon: { url: iconUrl },
      };
    }

    if (geomType === 'LineString') {
      return {
        strokeColor: '#FF0000',
        strokeOpacity: 0.45,
        strokeWeight: 3,
      };
    }

    return {};
  });
}

function initMap() {
  const canvas = document.getElementById('map_canvas');
  if (!canvas) return;

  const { path, center } = getQueryParams();

  const map = new google.maps.Map(canvas, {
    center,
    zoom: 13,
    mapTypeId: google.maps.MapTypeId.TERRAIN,
  });

  applyLayerStyle(map);

  // 山データと選択されたルートのGeoJSONを読み込み（map.html 基準のパス）
  map.data.loadGeoJson('geojson/mountain.geojson');
  if (path) {
    map.data.loadGeoJson(`geojson/${path}.geojson`);
  }

  const infoWindow = new google.maps.InfoWindow();
  map.data.addListener('click', (event) => {
    const name = event.feature.getProperty('name') || '';
    const desc = event.feature.getProperty('description') || '';
    if (!name && !desc) return;

    infoWindow.setContent(
      `<div><strong>${name}</strong>${desc ? `<div>${desc}</div>` : ''}</div>`
    );
    infoWindow.setPosition(event.latLng);
    infoWindow.open(map);
  });
}

window.addEventListener('DOMContentLoaded', () => {
  if (window.google && google.maps) {
    initMap();
  } else {
    window.addEventListener('load', initMap);
  }
});
